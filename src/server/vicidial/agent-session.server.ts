/**
 * VICIdial agent authentication + session service (server-only).
 *
 * This service owns the *architecture* of the login contract. It intentionally
 * does NOT contain a guessed authentication query: until the live schema is
 * inspected, `authenticateAgentSession` returns a safe `not_implemented` result.
 */
import type {
  VicidialCockpitBootstrap,
  VicidialLoginCapabilities,
  VicidialLoginField,
  VicidialLoginRequest,
  VicidialLoginResult,
  VicidialResolvedValue,
} from "@/lib/vicidial/contracts";
import { isVicidialConfigured } from "./db.server";
import { findConfiguredServer } from "./repositories.server";

const USER_FIELD: VicidialLoginField = {
  key: "user",
  label: "Agent ID",
  secret: false,
  required: true,
  helpText: "Your VICIdial agent login.",
};

const PASSWORD_FIELD: VicidialLoginField = {
  key: "password",
  label: "Agent password",
  secret: true,
  required: true,
};

/**
 * Describes what the login form should collect. Server-derived values (server
 * selection today; phone/campaign once the schema is confirmed) are reported as
 * `resolved` so the UI can say Artemis handled them.
 */
export async function getLoginCapabilities(): Promise<VicidialLoginCapabilities> {
  if (!isVicidialConfigured()) {
    return {
      readiness: "not_configured",
      fields: [],
      resolved: [],
      server: null,
      message:
        "VICIdial is not configured for this environment yet. Agent sign-in stays in prototype mode.",
    };
  }

  let server: VicidialLoginCapabilities["server"] = null;
  try {
    const found = await findConfiguredServer();
    if (found) {
      server = { serverId: found.serverId, serverIp: found.serverIp, active: found.active };
    }
  } catch {
    // Unavailable backend must not break the login screen.
  }

  const resolved: VicidialResolvedValue[] = server
    ? [
        {
          key: "serverId",
          source: "derived",
          label: `Telephony server ${server.serverId}`,
        },
      ]
    : [];

  return {
    readiness: "schema_inspection_pending",
    fields: [USER_FIELD, PASSWORD_FIELD],
    resolved,
    server,
    message:
      "VICIdial is connected. Agent authentication is pending schema confirmation, so sign-in is not enabled yet.",
  };
}

/**
 * Entry point for real agent authentication.
 *
 * Deliberately unimplemented: the live VICIdial login contract (users, phones,
 * campaign permissions, live-agent registration) must be confirmed first.
 */
export async function authenticateAgentSession(
  _request: VicidialLoginRequest,
): Promise<VicidialLoginResult> {
  if (!isVicidialConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message: "VICIdial sign-in is not available in this environment.",
    };
  }

  return {
    ok: false,
    reason: "not_implemented",
    message:
      "VICIdial agent sign-in is not enabled yet. Artemis is waiting on live schema confirmation.",
  };
}

/** Cockpit bootstrap. Returns prototype mode until sessions are real. */
export async function getCockpitBootstrap(): Promise<VicidialCockpitBootstrap> {
  const configured = isVicidialConfigured();
  return {
    mode: "prototype",
    session: null,
    reference: { campaigns: [], dispositions: [], pauseCodes: [] },
    message: configured
      ? "VICIdial backend reachable. Cockpit is running on demonstration data until agent sessions are enabled."
      : "Running in Artemis prototype mode.",
  };
}
