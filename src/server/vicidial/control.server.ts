import { readAgentSession } from "./session.server";
import { findConfiguredServer, findLiveAgentState, insertUserDialLog, queueAgentLoginOriginate } from "./repositories.server";
import { vicidialExecute, vicidialQuery, withVicidialTransaction } from "./db.server";
import type { RowDataPacket } from "mysql2";
import { normalizeUsDialNumber } from "@/lib/vicidial/runtime";
import { readAgentChannelState, waitForAgentChannel, waitForAgentConference, waitForEndpointOnline } from "./asterisk-readiness.server";

async function context() {
  const stored = await readAgentSession();
  const user = stored?.user;
  const campaignId = stored?.campaignId;
  const server = await findConfiguredServer();
  if (!stored || !user || !campaignId || !server) throw new Error("No authenticated agent session");
  const live = await findLiveAgentState({ user: user.user, serverIp: server.serverIp });
  if (!live) throw new Error("No active agent session");
  return { stored, user, campaignId, server, live };
}

export async function setAgentReady(ready: boolean, pauseCode?: string) {
  const { stored, user, server, live } = await context();
  if (live.status === "INCALL") throw new Error("End the active call before changing status");
  if (ready) {
    const sipUser = stored.liveSession?.sipUser || stored.phoneStage?.phone.phoneLogin;
    const conference = live.confExten || stored.liveSession?.confExten;
    const phone = stored.phoneStage?.phone;
    if (!sipUser || !conference || !phone) throw new Error("Phone session is unavailable; sign in again");

    // READY is campaign eligibility. Keep the agent paused until Asterisk proves
    // that the correct endpoint is actually Up inside this agent's ConfBridge.
    await vicidialExecute(
      "UPDATE vicidial_live_agents SET status='PAUSED',pause_code='PHONE',last_state_change=NOW(),last_update_time=NOW() WHERE user=? AND server_ip=? LIMIT 1",
      [user.user, server.serverIp],
    );
    let channelState = await readAgentChannelState(sipUser, conference);
    if (channelState === "ABSENT") {
      if (!(await waitForEndpointOnline(sipUser)))
        throw new Error("Phone is still registering. Wait for Phone Ready, then press Go ready again");
      // A login-time originate may be crossing the registration boundary. Give
      // it a short window to materialize before creating another manager row.
      channelState = await waitForAgentChannel(sipUser, conference);
    }
    if (channelState === "ABSENT") {
      type RecentOriginateRow = RowDataPacket & { man_id: number | string };
      const recent = await vicidialQuery<RecentOriginateRow>(
        `SELECT man_id FROM vicidial_manager
          WHERE server_ip=? AND cmd_line_b=? AND action='Originate'
            AND entry_date >= (NOW() - INTERVAL 65 SECOND)
            AND status IN ('NEW','UPDATED')
          ORDER BY man_id DESC LIMIT 1`,
        [server.serverIp, `Channel: PJSIP/${sipUser}`],
      );
      if (!recent.length) {
        const callerId = `L${Math.floor(Date.now() / 1000).toString().slice(-8)}${Math.floor(Math.random() * 900 + 100)}${sipUser}`.slice(0, 20);
        const configuredProtocol = (phone.protocol || "SIP").toUpperCase();
        const protocol = configuredProtocol === "IAX2" ? "IAX2" : configuredProtocol === "PJSIP" ? "PJSIP" : "SIP";
        await withVicidialTransaction(async (tx) => {
          await insertUserDialLog({ user: user.user, callerCode: callerId, confExten: conference, loginContext: process.env["VICIDIAL_LOGIN_CONTEXT"] || "default", sipDial: `TEMP${protocol}/${sipUser}-DiaL`, tx });
          await queueAgentLoginOriginate({ serverIp: server.serverIp, sipUser, protocol, confExten: conference, callerId, loginContext: process.env["VICIDIAL_LOGIN_CONTEXT"] || "default", tx });
        });
      }
    }
    if (!(await waitForAgentConference(sipUser, conference))) {
      throw new Error("Phone is not connected. Answer the incoming Artemis phone call, then press Go ready again");
    }
  }
  await vicidialExecute(
    "UPDATE vicidial_live_agents SET status=?,pause_code=?,last_state_change=NOW(),last_update_time=NOW() WHERE user=? AND server_ip=? LIMIT 1",
    [
      ready ? "READY" : "PAUSED",
      ready ? "" : (pauseCode || "PAUSE").slice(0, 6),
      user.user,
      server.serverIp,
    ],
  );
  return { ok: true as const };
}

export async function dispositionCurrentLead(status: string, notes: string) {
  const { user, server, live } = await context();
  if (!live.leadId) throw new Error("No active lead");
  const leadId = live.leadId;
  await withVicidialTransaction(async (tx) => {
    await tx.execute(
      "UPDATE vicidial_list SET status=?,comments=CONCAT_WS('\\n',NULLIF(comments,''),?) WHERE lead_id=? LIMIT 1",
      [status.slice(0, 6), notes.trim().slice(0, 255), leadId],
    );
    await tx.execute("DELETE FROM vicidial_auto_calls WHERE lead_id=? AND server_ip=?", [
      leadId,
      server.serverIp,
    ]);
    await tx.execute(
      "UPDATE vicidial_live_agents SET status='PAUSED',lead_id=0,callerid='',channel='',uniqueid='',last_call_finish=NOW(),last_state_change=NOW() WHERE user=? AND server_ip=? LIMIT 1",
      [user.user, server.serverIp],
    );
  });
  return { ok: true as const, leadId };
}

export async function queueManualDial(phone: string) {
  const { stored, user, campaignId, server, live } = await context();
  if (!user.permissions.agentCallManual)
    throw new Error("Manual dialing is not enabled for this agent");
  if (!live.confExten) throw new Error("Agent conference is unavailable");
  const sipUser = stored.liveSession?.sipUser || stored.phoneStage?.phone.phoneLogin;
  if (!sipUser || (await readAgentChannelState(sipUser, live.confExten)) !== "CONNECTED") {
    await vicidialExecute(
      "UPDATE vicidial_live_agents SET status='PAUSED',pause_code='PHONE',last_state_change=NOW(),last_update_time=NOW() WHERE user=? AND server_ip=? LIMIT 1",
      [user.user, server.serverIp],
    );
    throw new Error("Phone is not connected to the agent conference. Press Go ready and answer the phone first");
  }
  const national = normalizeUsDialNumber(phone);
  if (!national) throw new Error("Enter a valid 10-digit US number");
  type CampaignDialRow = RowDataPacket & {
    campaign_cid: string | null;
    dial_prefix: string | null;
    omit_phone_code: string | null;
    dial_timeout: number | string | null;
    ext_context: string | null;
  };
  const campaigns = await vicidialQuery<CampaignDialRow>(
    `SELECT c.campaign_cid,c.dial_prefix,c.omit_phone_code,c.dial_timeout,s.ext_context
       FROM vicidial_campaigns c JOIN servers s ON s.server_ip=?
      WHERE c.campaign_id=? AND c.active='Y' LIMIT 1`,
    [server.serverIp, campaignId],
  );
  const dial = campaigns[0];
  if (!dial) throw new Error("Campaign dialing is unavailable");
  const campaignCid = String(dial.campaign_cid || "").replace(/\D/g, "");
  if (!/^\d{10,11}$/.test(campaignCid)) throw new Error("Campaign caller ID is not configured");
  type ManualLeadRow = RowDataPacket & {
    lead_id: number | string;
    list_id: number | string;
    phone_code: string | null;
    phone_number: string;
    state: string | null;
  };
  const leads = await vicidialQuery<ManualLeadRow>(
    `SELECT vl.lead_id,vl.list_id,vl.phone_code,vl.phone_number,vl.state
       FROM vicidial_list vl JOIN vicidial_lists vls ON vls.list_id=vl.list_id
      WHERE vls.campaign_id=? AND vls.active='Y' AND vl.phone_number=?
      ORDER BY (vl.lead_id=?) DESC,vl.lead_id ASC LIMIT 1`,
    [campaignId, national, live.leadId ?? 0],
  );
  const lead = leads[0];
  if (!lead) throw new Error("Select an existing campaign lead before manual dialing");
  const code = String(lead.phone_code || "1").replace(/\D/g, "") || "1";
  const prefix = String(dial.dial_prefix || "9");
  const dialed = `${prefix}${String(dial.omit_phone_code).toUpperCase() === "Y" ? "" : code}${national}`;
  const contextName = dial.ext_context || "default";
  const timeout = Math.max(5, Number(dial.dial_timeout || 60)) * 1000;
  const now = new Date();
  const stamp = `${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}${String(now.getUTCHours()).padStart(2, "0")}${String(now.getUTCMinutes()).padStart(2, "0")}${String(now.getUTCSeconds()).padStart(2, "0")}`;
  const callerCode = `M${stamp}${String(lead.lead_id).padStart(9, "0").slice(-9)}`;
  const cidHeader = `Callerid: \"${callerCode}\" <${campaignCid}>`;
  const channel = `Local/${live.confExten}@${contextName}/n`;
  const result = await withVicidialTransaction(async (tx) => {
    const manager = await tx.execute(
      `INSERT INTO vicidial_manager
        (uniqueid,entry_date,status,response,server_ip,channel,action,callerid,cmd_line_b,cmd_line_c,cmd_line_d,cmd_line_e,cmd_line_f,cmd_line_g)
       VALUES ('',NOW(),'NEW','N',?,'','Originate',?,CONCAT('Exten: ',?),CONCAT('Context: ',?),CONCAT('Channel: ',?),'Priority: 1',?,CONCAT('Timeout: ',?))`,
      [server.serverIp, callerCode, dialed, contextName, channel, cidHeader, timeout],
    );
    await tx.execute(
      "INSERT INTO vicidial_dial_log (caller_code,lead_id,server_ip,call_date,extension,channel,context,timeout,outbound_cid) VALUES (?,?,?,NOW(),?,?,?,?,?)",
      [callerCode, lead.lead_id, server.serverIp, dialed, channel, contextName, timeout, cidHeader],
    );
    await tx.execute(
      "INSERT INTO vicidial_auto_calls (server_ip,campaign_id,status,lead_id,callerid,phone_code,phone_number,call_time,call_type) VALUES (?,?, 'XFER',?,?,?,?,NOW(),'OUT')",
      [server.serverIp, campaignId, lead.lead_id, callerCode, code, national],
    );
    await tx.execute(
      "INSERT INTO vicidial_lead_24hour_calls (lead_id,list_id,call_date,phone_number,phone_code,state,call_type) VALUES (?,?,NOW(),?,?,?,'MANUAL')",
      [lead.lead_id, lead.list_id, national, code, lead.state || ""],
    );
    await tx.execute(
      "INSERT INTO vicidial_dial_cid_log (caller_code,call_date,call_type,call_alt,outbound_cid,outbound_cid_type) VALUES (?,NOW(),'MANUAL','MAIN',?,'CAMPAIGN_CID')",
      [callerCode, campaignCid],
    );
    await tx.execute(
      "INSERT INTO vicidial_user_dial_log (caller_code,user,call_date,call_type,notes) VALUES (?,?,NOW(),'M','MAIN CAMPAIGN_CID')",
      [callerCode, user.user],
    );
    await tx.execute(
      "UPDATE vicidial_live_agents SET status='INCALL',last_call_time=NOW(),callerid=?,lead_id=?,comments='MANUAL',calls_today=(calls_today+1),external_hangup=0,external_status='',external_pause='',external_dial='',last_state_change=NOW(),pause_code='',preview_lead_id=0 WHERE user=? AND server_ip=? LIMIT 1",
      [callerCode, lead.lead_id, user.user, server.serverIp],
    );
    await tx.execute(
      "UPDATE vicidial_campaign_agents SET calls_today=(calls_today+1) WHERE user=? AND campaign_id=?",
      [user.user, campaignId],
    );
    return manager.insertId;
  });
  return { ok: true as const, requestId: String(result), callerCode, leadId: String(lead.lead_id) };
}
