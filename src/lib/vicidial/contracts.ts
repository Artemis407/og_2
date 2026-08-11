/**
 * Artemis ⇄ VICIdial API contracts (browser-safe).
 *
 * The login contract is deliberately *capability driven*: Artemis asks the
 * server which fields the live VICIdial installation actually requires, then
 * renders only those. Nothing about the VICIdial login query is hard-coded in
 * the browser, and no field is invented client-side.
 */
import type {
  ArtemisDialerBinding,
  VicidialAgentSession,
  VicidialCampaign,
  VicidialLiveAgentState,
  VicidialPhone,
  VicidialLead,
  VicidialServer,
} from "./types";

export type ArtemisDialerBootstrapResult =
  | { ok: true; binding: ArtemisDialerBinding; campaigns: VicidialCampaign[]; message: string }
  | { ok: false; reason: "mapping_missing" | "dialer_user_missing" | "phone_unavailable" | "not_configured" | "unavailable"; message: string };

/** Fields the login form may need to collect, resolved server-side. */
export type VicidialLoginFieldKey =
  | "user"
  | "password"
  | "phoneLogin"
  | "phonePassword"
  | "extension"
  | "campaignId"
  | "serverId";

export type VicidialLoginField = {
  key: VicidialLoginFieldKey;
  label: string;
  /** Rendered as a password input and never persisted client-side. */
  secret: boolean;
  required: boolean;
  helpText?: string;
  /** Present for select-style fields (campaign, server). */
  options?: { value: string; label: string }[];
};

/**
 * Why a field is being asked for, or why it is not. Used by the UI to explain
 * "Artemis determined this for you" instead of exposing technical detail.
 */
export type VicidialResolvedValue = {
  key: VicidialLoginFieldKey;
  source: "system_default" | "derived" | "single_option" | "agent_input";
  label: string;
};

export type VicidialIntegrationReadiness = "not_configured" | "schema_inspection_pending" | "ready";

/** Response of the login-capabilities probe. */
export type VicidialLoginCapabilities = {
  readiness: VicidialIntegrationReadiness;
  /** Fields the agent must fill in, in render order. */
  fields: VicidialLoginField[];
  /** Values Artemis resolves without agent input. */
  resolved: VicidialResolvedValue[];
  /** Safe, user-facing explanation of the current readiness state. */
  message: string;
  /** Server Artemis will bind the session to, when already determinable. */
  server: Pick<VicidialServer, "serverId" | "serverIp" | "active"> | null;
};

export type VicidialLoginRequest = {
  /** Only keys advertised in `capabilities.fields` are accepted server-side. */
  values: Partial<Record<VicidialLoginFieldKey, string>>;
};

/* --------------------- Stage 1 — phone authentication ---------------------- */

/**
 * Safe result of VICIdial phone authentication (native stage 1).
 * The phone password is verified server-side and never leaves the server.
 */
export type VicidialPhoneAuthResult =
  | {
      ok: true;
      /** Safe phone facts only — no password material. */
      phone: VicidialPhone;
      message: string;
    }
  | {
      ok: false;
      reason: "invalid_phone_credentials" | "not_configured" | "unavailable";
      message: string;
    };

/* ------------------------ Stage 2 — agent + campaign ----------------------- */

/**
 * Why a campaign the installation *does* have is not offered to this agent.
 * Derived from real VICIdial state — never guessed.
 */
export type VicidialCampaignBlocker = {
  campaignId: string;
  campaignName: string | null;
  reason:
    | "campaign_inactive"
    | "user_group_permission"
    | "allowed_campaigns"
    | "campaign_agent_mapping"
    | "other_restriction";
  detail: string;
};

export type VicidialCampaignDiscovery = {
  ok: boolean;
  campaigns: VicidialCampaign[];
  /** Campaigns the agent is actually permitted on and that are active. */
  permittedCampaigns: VicidialCampaign[];
  /** Safe diagnostics for campaigns that exist but are not selectable. */
  diagnostics: VicidialCampaignBlocker[];
  /** True when the list was re-queried from VICIdial for this response. */
  fresh: boolean;
  message: string;
};

export type VicidialLoginResult =
  | {
      ok: true;
      session: VicidialAgentSession;
      campaignDiscovery: VicidialCampaignDiscovery;
      /** Verified stage-4 result. Navigation requires `liveSession.ok`. */
      liveSession: VicidialLiveSessionResult;
    }
  | {
      ok: false;
      /** Safe generic reasons only — never schema or SQL detail. */
      reason:
        | "invalid_credentials"
        | "inactive_user"
        | "no_permitted_campaign"
        | "phone_unavailable"
        | "phone_stage_required"
        | "campaign_selection_required"
        | "live_session_failed"
        | "not_configured"
        | "not_implemented"
        | "unavailable";
      message: string;
      /** When further input is needed, the next fields to render. */
      nextFields?: VicidialLoginField[];
      /** Campaign choices when selection is required. */
      campaigns?: VicidialCampaign[];
      /** Full discovery payload (incl. diagnostics) when campaigns were read. */
      campaignDiscovery?: VicidialCampaignDiscovery;
      phones?: VicidialPhone[];
    };

/* --------------------- Stage 4 — live-agent session ------------------------ */

/**
 * Result of establishing a real VICIdial live-agent session.
 * `sessionId` is the MEETME conference extension VICIdial itself uses.
 */
export type VicidialLiveSessionResult =
  | {
      ok: true;
      sessionId: string;
      liveAgent: VicidialLiveAgentState | null;
      /** Only true once the expected VICIdial live-agent state is confirmed. */
      dialingReady: boolean;
      state: "pending_asterisk" | "ready";
      message: string;
    }
  | {
      ok: false;
      reason:
        | "not_configured"
        | "not_authenticated"
        | "phone_stage_required"
        | "campaign_required"
        | "no_conference_available"
        | "unavailable";
      message: string;
    };

/** Telephony/dialing readiness reported to the cockpit. */

export type VicidialOperationalState = {
  /** True once an agent is authenticated against VICIdial. */
  authenticated: boolean;
  /** Whether the agent must pick a campaign before dialing. */
  campaignSelectionRequired: boolean;
  /** Whether Artemis can start dialing (needs an active campaign + phone). */
  dialingAvailable: boolean;
  /** Whether a phone/extension association was resolved for this agent. */
  phoneAssociated: boolean;
  /** True only when a real vicidial_live_agents row exists for this agent. */
  liveSessionActive: boolean;
  /** Machine-readable reasons dialing is unavailable. */
  blockers: (
    | "no_active_campaign"
    | "no_phone_association"
    | "live_agent_session_not_started"
    | "not_authenticated"
  )[];
};

/** Cockpit bootstrap payload — everything the cockpit needs to initialize. */
export type VicidialCockpitBootstrap = {
  mode: "vicidial" | "prototype";
  session: VicidialAgentSession | null;
  operational: VicidialOperationalState;
  /** Reference data the cockpit hydrates its selectors from. */
  reference: {
    campaigns: VicidialCampaign[];
    dispositions: { status: string; label: string }[];
    pauseCodes: { pauseCode: string; label: string }[];
  };
  runtime: {
    lead: VicidialLead | null;
    callState: "offline" | "connecting" | "ready" | "paused" | "ringing" | "incall" | "wrapup";
    callerCode: string | null;
    conferenceId: string | null;
    hopperReady: number;
    powerDialEnabled: boolean;
    lastChangedAt: string | null;
  };
  message: string;
};

export const EMPTY_COCKPIT_BOOTSTRAP: VicidialCockpitBootstrap = {
  mode: "prototype",
  session: null,
  operational: {
    authenticated: false,
    campaignSelectionRequired: false,
    dialingAvailable: false,
    phoneAssociated: false,
    liveSessionActive: false,
    blockers: ["not_authenticated"],
  },
  reference: { campaigns: [], dispositions: [], pauseCodes: [] },
  runtime: {
    lead: null,
    callState: "offline",
    callerCode: null,
    conferenceId: null,
    hopperReady: 0,
    powerDialEnabled: false,
    lastChangedAt: null,
  },
  message: "Running in Artemis prototype mode. VICIdial agent session bootstrap is not active yet.",
};
