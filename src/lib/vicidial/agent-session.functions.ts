/**
 * Client-callable VICIdial server functions.
 *
 * Only these functions cross the browser boundary. All DB access, credentials,
 * and SQL stay inside `src/server/vicidial/*`.
 */
import { createServerFn } from "@tanstack/react-start";

import type {
  VicidialCockpitBootstrap,
  VicidialLoginCapabilities,
  VicidialLoginFieldKey,
  VicidialLoginResult,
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

export const getVicidialLoginCapabilities = createServerFn({ method: "GET" }).handler(
  async (): Promise<VicidialLoginCapabilities> => {
    const { getLoginCapabilities } = await import("@/server/vicidial/agent-session.server");
    return getLoginCapabilities();
  },
);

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
