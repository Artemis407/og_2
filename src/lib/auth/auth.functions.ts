import { createServerFn } from "@tanstack/react-start";

const credentials = (input: { email?: string; password?: string; displayName?: string }) => ({
  email: String(input?.email ?? "").slice(0, 254),
  password: String(input?.password ?? "").slice(0, 200),
  displayName: String(input?.displayName ?? "").slice(0, 160),
});

export const artemisSignUp = createServerFn({ method: "POST" }).inputValidator(credentials)
  .handler(async ({ data }) => (await import("@/server/auth/auth.server")).signUp(data));
export const artemisSignIn = createServerFn({ method: "POST" }).inputValidator(credentials)
  .handler(async ({ data }) => (await import("@/server/auth/auth.server")).signIn(data));
export const artemisAdminSignIn = createServerFn({ method: "POST" }).inputValidator(credentials)
  .handler(async ({ data }) => (await import("@/server/auth/auth.server")).signInAdministrator(data));
export const artemisSignOut = createServerFn({ method: "POST" })
  .handler(async () => (await import("@/server/auth/auth.server")).signOut());
export const getCurrentArtemisUser = createServerFn({ method: "GET" })
  .handler(async () => (await import("@/server/auth/auth.server")).currentUser());
export const prepareArtemisCockpit = createServerFn({ method: "POST" })
  .handler(async () => (await import("@/server/vicidial/agent-session.server")).prepareCurrentPersonDialerSession());
export const getCommandCenterAccess = createServerFn({ method: "GET" }).handler(async () => {
  const { readArtemisUserSession, hasArtemisPermission } = await import("@/server/auth/session.server");
  const person = await readArtemisUserSession();
  return {
    authorized: hasArtemisPermission(person, "command_center.access"),
    developmentAuthMode: process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION === "false" && person?.role === "super_admin",
  };
});
