/**
 * Client-callable administrative gateway server functions.
 *
 * The administrator password crosses this boundary once, over the same-origin
 * HTTPS RPC, is verified server-side, and is never stored, logged, or echoed.
 */
import { createServerFn } from "@tanstack/react-start";

import type { AdminGatewayStatus, AdminLoginResult } from "./admin-contracts";

export const getArtemisAdminGatewayStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminGatewayStatus> => {
    const { getAdminGatewayStatus } = await import("@/server/vicidial/admin-auth.server");
    return getAdminGatewayStatus();
  },
);

export const artemisAdminLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { user: string; password: string; dialerId?: string }) => ({
    user: String(input?.user ?? "").slice(0, 100),
    password: String(input?.password ?? "").slice(0, 200),
    dialerId: input?.dialerId ? String(input.dialerId).slice(0, 64) : undefined,
  }))
  .handler(async ({ data }): Promise<AdminLoginResult> => {
    const { authenticateAdministrator } = await import("@/server/vicidial/admin-auth.server");
    return authenticateAdministrator(data);
  });

export const artemisAdminLogout = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ ok: true }> => {
    const { endAdminSession } = await import("@/server/vicidial/admin-auth.server");
    return endAdminSession();
  },
);

export const getCurrentArtemisAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const { readAdminSession } = await import("@/server/vicidial/admin-session.server");
  const session = await readAdminSession();
  return session
    ? {
        authenticated: true as const,
        user: session.user,
        fullName: session.fullName,
        userLevel: session.userLevel,
      }
    : { authenticated: false as const, user: null, fullName: null, userLevel: null };
});
