/**
 * Client-callable VICIdial server functions.
 *
 * Only these functions cross the browser boundary. All DB access, credentials,
 * and SQL stay inside `src/server/vicidial/*`.
 */
import { createServerFn } from "@tanstack/react-start";

import type {
  ArtemisDialerBootstrapResult,
  VicidialCampaignDiscovery,
  VicidialCockpitBootstrap,
  VicidialLiveSessionResult,
  VicidialLoginCapabilities,
  VicidialLoginFieldKey,
  VicidialLoginResult,
  VicidialPhoneAuthResult,
} from "./contracts";

const LOGIN_FIELD_KEYS: VicidialLoginFieldKey[] = [
  "user",
  "password",
  "phoneLogin",
  "phonePassword",
  "extension",
  "campaignId",
  "serverId",
];

export const bootstrapArtemisDialer = createServerFn({ method: "POST" })
  .handler(async (): Promise<ArtemisDialerBootstrapResult> => {
    const { prepareCurrentPersonDialerSession } = await import("@/server/vicidial/agent-session.server");
    return prepareCurrentPersonDialerSession();
  });

export const getVicidialLoginCapabilities = createServerFn({ method: "GET" }).handler(
  async (): Promise<VicidialLoginCapabilities> => {
    const { getLoginCapabilities } = await import("@/server/vicidial/agent-session.server");
    return getLoginCapabilities();
  },
);

/** Stage 1 — real VICIdial phone authentication. The password never returns. */
export const vicidialPhoneLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { phoneLogin: string; phonePassword: string }) => ({
    phoneLogin: String(input?.phoneLogin ?? "").slice(0, 100),
    phonePassword: String(input?.phonePassword ?? "").slice(0, 200),
  }))
  .handler(async ({ data }): Promise<VicidialPhoneAuthResult> => {
    const { authenticatePhoneStage } = await import("@/server/vicidial/agent-session.server");
    return authenticatePhoneStage(data);
  });

/** Stage 2 — real VICIdial agent authentication (requires stage 1). */
export const vicidialAgentLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { values: Record<string, string> }) => {
    const values: Partial<Record<VicidialLoginFieldKey, string>> = {};
    for (const key of LOGIN_FIELD_KEYS) {
      const value = input?.values?.[key];
      if (typeof value === "string" && value.length > 0 && value.length <= 200) {
        values[key] = value;
      }
    }
    return { values };
  })
  .handler(async ({ data }): Promise<VicidialLoginResult> => {
    const { authenticateAgentSession } = await import("@/server/vicidial/agent-session.server");
    return authenticateAgentSession(data);
  });

/** Live "Refresh Campaign List" — re-queries the VICIdial backend. */
export const refreshVicidialCampaigns = createServerFn({ method: "POST" })
  .inputValidator((input?: { user?: string; password?: string }) => ({
    user: String(input?.user ?? "").slice(0, 100),
    password: String(input?.password ?? "").slice(0, 200),
  }))
  .handler(async ({ data }): Promise<VicidialCampaignDiscovery> => {
    const { refreshPermittedCampaigns } = await import("@/server/vicidial/agent-session.server");
    return refreshPermittedCampaigns(data);
  });

/**
 * Stage 4 — establish the real VICIdial live-agent session for a selected
 * campaign. Never runs without a permitted active campaign.
 */
export const establishVicidialLiveSession = createServerFn({ method: "POST" })
  .inputValidator((input: { campaignId: string }) => ({
    campaignId: String(input?.campaignId ?? "").slice(0, 100),
  }))
  .handler(async ({ data }): Promise<VicidialLiveSessionResult> => {
    const { establishVicidialLiveAgentSession } =
      await import("@/server/vicidial/live-session.server");
    return establishVicidialLiveAgentSession(data);
  });

export const getVicidialCockpitBootstrap = createServerFn({ method: "GET" }).handler(
  async (): Promise<VicidialCockpitBootstrap> => {
    const { getCockpitBootstrap } = await import("@/server/vicidial/agent-session.server");
    return getCockpitBootstrap();
  },
);

export const vicidialAgentLogout = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ ok: true }> => {
    const { endAgentSession } = await import("@/server/vicidial/agent-session.server");
    return endAgentSession();
  },
);

/** Build a VICIphone launch URL for the currently authenticated live agent session. */
export const getVicidialWebphoneLaunch = createServerFn({ method: "GET" }).handler(
  async () => {
    const { getVicidialWebphoneLaunch } =
      await import("@/server/vicidial/webphone.server");
    return getVicidialWebphoneLaunch();
  },
);
