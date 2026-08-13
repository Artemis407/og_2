type AriChannel = {
  name?: string;
  state?: string;
  dialplan?: { app_name?: string; app_data?: string };
};

function ariBaseUrl() {
  return (process.env.ASTERISK_ARI_BASE_URL || "http://127.0.0.1:8088/ari").replace(/\/$/, "");
}

export type AgentChannelState = "ABSENT" | "RINGING" | "CONNECTED";

export function classifyAgentChannel(
  channels: AriChannel[],
  sipUser: string,
  conference: string,
): AgentChannelState {
  const endpoint = channels.filter((channel) =>
    String(channel.name || "").startsWith(`PJSIP/${sipUser}-`),
  );
  if (
    endpoint.some(
      (channel) =>
        channel.state === "Up" &&
        channel.dialplan?.app_name === "ConfBridge" &&
        String(channel.dialplan.app_data || "").split(",")[0] === conference,
    )
  ) return "CONNECTED";
  return endpoint.length ? "RINGING" : "ABSENT";
}

async function ariChannels(): Promise<AriChannel[]> {
  const username = process.env["ASTERISK_ARI_USERNAME"]?.trim();
  const password = process.env["ASTERISK_ARI_PASSWORD"]?.trim();
  if (!username || !password) throw new Error("Asterisk readiness service is not configured");
  const response = await fetch(`${ariBaseUrl()}/channels`, {
    headers: { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}` },
    signal: AbortSignal.timeout(2_000),
  });
  if (!response.ok) throw new Error("Asterisk readiness service is unavailable");
  return (await response.json()) as AriChannel[];
}

async function ariEndpoint(sipUser: string): Promise<{ state?: string }> {
  const username = process.env["ASTERISK_ARI_USERNAME"]?.trim();
  const password = process.env["ASTERISK_ARI_PASSWORD"]?.trim();
  if (!username || !password) throw new Error("Asterisk readiness service is not configured");
  const response = await fetch(`${ariBaseUrl()}/endpoints/PJSIP/${encodeURIComponent(sipUser)}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}` },
    signal: AbortSignal.timeout(2_000),
  });
  if (!response.ok) throw new Error("Phone registration is unavailable");
  return (await response.json()) as { state?: string };
}

export async function waitForEndpointOnline(sipUser: string, timeoutMs = 20_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await ariEndpoint(sipUser)).state === "online") return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

export async function waitForAgentChannel(sipUser: string, conference: string, timeoutMs = 3_000): Promise<AgentChannelState> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await readAgentChannelState(sipUser, conference);
    if (state !== "ABSENT") return state;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return "ABSENT";
}

export async function readAgentChannelState(sipUser: string, conference: string) {
  return classifyAgentChannel(await ariChannels(), sipUser, conference);
}

export async function waitForAgentConference(
  sipUser: string,
  conference: string,
  timeoutMs = 55_000,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await readAgentChannelState(sipUser, conference)) === "CONNECTED") return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}
