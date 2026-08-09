/**
 * PREVIEW-ONLY cockpit fixtures.
 *
 * This module is imported EXCLUSIVELY by `src/routes/cockpit-preview.tsx`.
 * Nothing in the production authentication path, the production cockpit route,
 * or any server module may import it. It contains fabricated demonstration data
 * only and never touches VICIdial.
 */
import type { VicidialCockpitBootstrap } from "./contracts";

/** Realistic demo agent/campaign session used for visual review only. */
export const PREVIEW_COCKPIT_BOOTSTRAP: VicidialCockpitBootstrap = {
  mode: "vicidial",
  session: {
    artemisSessionId: "preview-session",
    status: "active",
    startedAt: new Date().toISOString(),
    user: {
      user: "1042",
      userId: "1042",
      fullName: "Marcus Reed",
      active: true,
      userGroupId: "SALES",
      userLevel: 7,
      permissions: {
        agentCallManual: true,
        vicidialRecording: true,
        vicidialTransfers: true,
      },
      hasPhoneLogin: true,
      phoneLogin: "1042",
    },
    server: {
      serverId: "PREVIEW",
      serverIp: "0.0.0.0",
      serverDescription: "Artemis preview (no telephony)",
      active: true,
      activeAsteriskServer: false,
    },
    phone: {
      extension: "1042",
      phoneLogin: "1042",
      dialplanNumber: "1042",
      voicemailId: "1042",
      serverIp: "0.0.0.0",
      active: true,
      protocol: "SIP",
      autoAssigned: true,
    },
    campaign: {
      campaignId: "PREVIEW",
      campaignName: "AZ Solar / Roof — Spring (Preview)",
      active: true,
      dialMethod: "RATIO",
      permitted: true,
    },
    availableCampaigns: [],
    userGroup: { userGroupId: "SALES", groupName: "Outbound Sales" },
    liveAgent: {
      liveAgentId: "preview",
      user: "1042",
      serverIp: "0.0.0.0",
      campaignId: "PREVIEW",
      extension: "1042",
      status: "READY",
      lastUpdateAt: new Date().toISOString(),
      callsToday: 37,
      pauseCode: null,
      confExten: "9600000",
      leadId: "preview-lead",
      callerId: "PREVIEW",
    },
  },
  operational: {
    authenticated: true,
    campaignSelectionRequired: false,
    dialingAvailable: true,
    phoneAssociated: true,
    liveSessionActive: true,
    blockers: [],
  },
  reference: { campaigns: [], dispositions: [], pauseCodes: [] },
  runtime: {
    lead: null,
    callState: "ready",
    callerCode: null,
    conferenceId: "9600000",
    hopperReady: 1,
    powerDialEnabled: true,
    lastChangedAt: new Date().toISOString(),
  },
  message: "PREVIEW MODE — simulated cockpit data. No VICIdial connection is used.",
};
