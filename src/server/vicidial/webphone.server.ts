import type { RowDataPacket } from "mysql2";

import { vicidialQuery } from "./db.server";
import { readAgentSession } from "./session.server";

type PhoneWebphoneRow = RowDataPacket & {
  extension: string;
  server_ip: string;
  protocol: string | null;
  conf_secret: string | null;
  is_webphone: string | null;
  use_external_server_ip: string | null;
  codecs_list: string | null;
  webphone_dialpad: string | null;
  outbound_cid: string | null;
  webphone_auto_answer: string | null;
  webphone_settings: string | null;
};

type ServerWebphoneRow = RowDataPacket & {
  server_ip: string;
  external_server_ip: string | null;
  web_socket_url: string | null;
  external_web_socket_url: string | null;
};

type SystemWebphoneRow = RowDataPacket & {
  webphone_url: string | null;
  webphone_systemkey: string | null;
};

type SettingsContainerRow = RowDataPacket & {
  container_entry: string | null;
};

export type VicidialWebphoneLaunchResult =
  | {
      ok: true;
      url: string;
      extension: string;
    }
  | {
      ok: false;
      message: string;
    };

function b64(value: string): string {
  return Buffer.from(value, "utf8").toString("base64");
}

function scrubCodecs(value: string): string {
  return value.replace(/[ \-&]/g, "");
}

function stripWhitespaceOutsideQuotes(value: string): string {
  let result = "";
  let quoted = false;

  for (const char of value) {
    if (char === '"') {
      quoted = !quoted;
      result += char;
      continue;
    }

    if (!quoted && /\s/.test(char)) continue;
    result += char;
  }

  return result;
}

function scrubSettings(value: string): string {
  const output: string[] = [];

  for (const originalLine of value.split(/\r\n|\r|\n/)) {
    let line = originalLine;

    if (line.startsWith("#")) {
      line = "";
    }

    line = stripWhitespaceOutsideQuotes(line);

    if (line.length > 0) {
      output.push(line);
    }
  }

  return output.length > 0 ? `${output.join("\\n")}\\n` : "";
}

export async function getVicidialWebphoneLaunch(): Promise<VicidialWebphoneLaunchResult> {
  const session = await readAgentSession();

  if (
    !session?.phoneStage?.phone ||
    !session.user ||
    !session.liveSession
  ) {
    return {
      ok: false,
      message: "An active VICIdial agent session is required before starting the webphone.",
    };
  }

  const sessionPhone = session.phoneStage.phone;

  const phoneRows = await vicidialQuery<PhoneWebphoneRow>(
    `SELECT
       extension,
       server_ip,
       protocol,
       conf_secret,
       is_webphone,
       use_external_server_ip,
       codecs_list,
       webphone_dialpad,
       outbound_cid,
       webphone_auto_answer,
       webphone_settings
     FROM phones
     WHERE extension = ?
       AND server_ip = ?
       AND active = 'Y'
     LIMIT 1`,
    [sessionPhone.extension, sessionPhone.serverIp],
  );

  const phone = phoneRows[0];

  if (!phone?.conf_secret) {
    return {
      ok: false,
      message: "The authenticated phone does not have a registration secret.",
    };
  }

  if (phone.is_webphone !== "Y" && phone.is_webphone !== "Y_API_LAUNCH") {
    return {
      ok: false,
      message: "This VICIdial phone is not enabled as a webphone.",
    };
  }

  const serverRows = await vicidialQuery<ServerWebphoneRow>(
    `SELECT
       server_ip,
       external_server_ip,
       web_socket_url,
       external_web_socket_url
     FROM servers
     WHERE server_ip = ?
     LIMIT 1`,
    [phone.server_ip],
  );

  const server = serverRows[0];

  if (!server) {
    return {
      ok: false,
      message: "The VICIdial server for this phone could not be resolved.",
    };
  }

  const systemRows = await vicidialQuery<SystemWebphoneRow>(
    `SELECT webphone_url, webphone_systemkey
     FROM system_settings
     LIMIT 1`,
  );

  const system = systemRows[0];
  const webphoneUrl = system?.webphone_url?.trim() ?? "";

  if (!webphoneUrl) {
    return {
      ok: false,
      message: "VICIdial does not have a Webphone URL configured.",
    };
  }

  const useExternal = phone.use_external_server_ip === "Y";

  const registrationServer =
    useExternal && server.external_server_ip?.trim()
      ? server.external_server_ip.trim()
      : server.server_ip;

  const webSocketUrl =
    useExternal && server.external_web_socket_url?.trim()
      ? server.external_web_socket_url.trim()
      : server.web_socket_url?.trim() ?? "";

  let settings = "";

  if (phone.webphone_settings?.trim()) {
    const rows = await vicidialQuery<SettingsContainerRow>(
      `SELECT container_entry
       FROM vicidial_settings_containers
       WHERE container_id = ?
       LIMIT 1`,
      [phone.webphone_settings.trim()],
    );

    settings = scrubSettings(rows[0]?.container_entry ?? "");
  }

  let options = "INITIAL_LOAD";

  switch (phone.webphone_dialpad) {
    case "Y":
      options += "--DIALPAD_Y";
      break;
    case "N":
      options += "--DIALPAD_N";
      break;
    case "TOGGLE":
      options += "--DIALPAD_TOGGLE";
      break;
    case "TOGGLE_OFF":
      options += "--DIALPAD_OFF_TOGGLE";
      break;
  }

  if (phone.webphone_auto_answer === "Y") {
    options += "--AUTOANSWER_Y";
  } else if (phone.webphone_auto_answer === "N") {
    options += "--AUTOANSWER_N";
  }

  if (settings) {
    options += `--SETTINGS${settings}`;
  }

  if (webSocketUrl) {
    options += `--WEBSOCKETURL${webSocketUrl}`;
  }

  const params = new URLSearchParams();

  // Preserve native VICIdial/VICIphone launch format.
  params.append("phone_login", b64(phone.extension));
  params.append("phone_login", b64(phone.extension));
  params.append("phone_pass", b64(phone.conf_secret));
  params.append("server_ip", b64(registrationServer));
  params.append("callerid", b64(phone.outbound_cid ?? ""));
  params.append("protocol", b64(phone.protocol ?? "SIP"));
  params.append("codecs", b64(scrubCodecs(phone.codecs_list ?? "")));
  params.append("options", b64(options));
  params.append("system_key", b64(system?.webphone_systemkey ?? ""));

  return {
    ok: true,
    url: `${webphoneUrl}?${params.toString()}`,
    extension: phone.extension,
  };
}
