/**
 * Artemis ⇄ VICIdial domain model (browser-safe).
 *
 * These types describe VICIdial *concepts* as Artemis represents them. They are
 * intentionally conservative: fields we have not yet confirmed against the live
 * VICIdial schema (revision 4009 / db schema 1744) are marked `unknown`-safe or
 * optional and MUST NOT be invented in queries.
 *
 * Rules encoded here:
 *  - VICIdial primary identifiers are always preserved (`*Id` fields) even when
 *    Artemis renders a human-readable label.
 *  - No password, hash, or credential field ever appears in a domain model.
 *  - Every model carries a `raw` escape hatch only on the server side; browser
 *    types stay narrow.
 */

/** VICIdial stores many booleans as 'Y'/'N'. Adapters normalize to boolean. */
export type VicidialYesNo = "Y" | "N";

export type VicidialEntityRef<TId extends string | number = string> = {
  /** VICIdial primary key value — preserved verbatim. */
  id: TId;
  /** Human-readable label for Artemis UI. */
  label: string;
};

export type ArtemisDialerBinding = {
  personId: string;
  dialerIdentityId: string;
  vicidialUser: string;
  assignedPhone: {
    assignmentId: string;
    phoneLogin: string;
    extension: string;
    assignedAt: string;
  };
};

/* ---------------------------------- Server --------------------------------- */

export type VicidialServer = {
  serverId: string;
  serverIp: string;
  serverDescription: string | null;
  active: boolean;
  activeAsteriskServer: boolean | null;
};

/* ----------------------------------- User ---------------------------------- */

export type VicidialUserGroup = {
  userGroupId: string;
  groupName: string | null;
  /** Campaign ids this group is allowed to use, when derivable. */
  allowedCampaignIds?: string[];
};

/** Agent/user identity. Never carries a password or hash. */
export type VicidialAgentUser = {
  /** vicidial_users.user (login) — canonical identifier used by the dialer. */
  user: string;
  /** vicidial_users.user_id (numeric surrogate) when available. */
  userId: string | null;
  fullName: string | null;
  active: boolean;
  userGroupId: string | null;
  userLevel: number | null;
  /** Named permission flags, normalized from Y/N columns. */
  permissions: VicidialPermissionFlags;
  /**
   * Raw VICIdial permission values (never credentials). Preserved because some
   * VICIdial permission columns are multi-value enums, not Y/N booleans.
   */
  rawPermissions?: Record<string, string>;
  /** True when vicidial_users.phone_login is populated. The value is safe. */
  hasPhoneLogin: boolean;
  /** vicidial_users.phone_login (an extension/login id, not a secret). */
  phoneLogin: string | null;
};

/**
 * Permission surface. Keys are added only after the live schema confirms the
 * backing column; consumers must treat missing keys as "unknown", not "false".
 */
export type VicidialPermissionFlags = Partial<
  Record<
    | "agentChooseIngroups"
    | "agentChooseBlended"
    | "agentCallManual"
    | "manualDialOverride"
    | "agentOnlyCallbacks"
    | "scheduledCallbacks"
    | "changeAgentCampaign"
    | "vicidialRecording"
    | "vicidialTransfers"
    | "vdcAgentApiAccess"
    | "closerCampaigns"
    | "modifyLeads"
    | "hideCustomerData"
    | "alterCustomerData"
    | "viewReports",
    boolean
  >
>;

/* ---------------------------------- Phone ---------------------------------- */

/** Phone/extension registration. Phone password is never exposed. */
export type VicidialPhone = {
  /** phones.extension */
  extension: string;
  /** phones.login — the phone login the agent interface uses. */
  phoneLogin: string;
  dialplanNumber: string | null;
  voicemailId: string | null;
  serverIp: string;
  active: boolean;
  /** phones.phone_type / protocol when available (SIP, IAX2, EXTERNAL...). */
  protocol: string | null;
  /** True when Artemis can supply this phone without agent input. */
  autoAssigned: boolean;
};

/* --------------------------------- Campaign -------------------------------- */

export type VicidialCampaign = {
  campaignId: string;
  campaignName: string | null;
  active: boolean;
  dialMethod: string | null;
  /** vicidial_campaigns.campaign_allow_inbound etc., normalized when confirmed. */
  allowsInbound?: boolean;
  autoDialLevel?: string | null;
  /** Whether the logged-in user is permitted on this campaign. */
  permitted: boolean;
};

export type VicidialInboundGroup = {
  groupId: string;
  groupName: string | null;
  active: boolean;
};

/* ----------------------------- Session / state ----------------------------- */

export type VicidialAgentSessionStatus =
  | "unauthenticated"
  | "authenticating"
  | "campaign_selection_required"
  | "phone_selection_required"
  | "active"
  | "paused"
  | "ended"
  | "error";

/**
 * The authenticated Artemis agent session. This is the typed bootstrap payload
 * the Agent Cockpit receives. It contains identifiers and labels only.
 */
export type VicidialAgentSession = {
  /** Artemis-issued opaque session id (never a VICIdial credential). */
  artemisSessionId: string;
  status: VicidialAgentSessionStatus;
  startedAt: string;
  user: VicidialAgentUser;
  server: VicidialServer | null;
  phone: VicidialPhone | null;
  campaign: VicidialCampaign | null;
  availableCampaigns: VicidialCampaign[];
  userGroup: VicidialUserGroup | null;
  /** vicidial_live_agents mirror, when the session has been registered. */
  liveAgent: VicidialLiveAgentState | null;
};

export type VicidialLiveAgentState = {
  /** vicidial_live_agents.live_agent_id when available. */
  liveAgentId: string | null;
  user: string;
  serverIp: string;
  campaignId: string | null;
  extension: string | null;
  status: string | null;
  lastUpdateAt: string | null;
  callsToday: number | null;
  pauseCode: string | null;
  confExten: string | null;
  leadId: string | null;
  callerId: string | null;
};

export type VicidialCallState =
  | "idle"
  | "ready"
  | "paused"
  | "dialing"
  | "live"
  | "hold"
  | "wrapup"
  | "transferring";

/* ------------------------- Lead / list / disposition ----------------------- */

export type VicidialLead = {
  leadId: string;
  listId: string | null;
  firstName: string | null;
  middleInitial?: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  alternatePhone?: string | null;
  address1: string | null;
  address2?: string | null;
  address3?: string | null;
  city: string | null;
  state: string | null;
  province?: string | null;
  postalCode: string | null;
  countryCode?: string | null;
  status: string | null;
  comments: string | null;
  email: string | null;
  sourceId: string | null;
  vendorLeadCode: string | null;
};

/** Browser-safe customer context resolved from one authoritative VICIdial lead. */
export type LeadContext = VicidialLead & {
  campaignId: string;
  displayName: string;
  normalizedAddress: string | null;
};

export type VicidialList = {
  listId: string;
  listName: string | null;
  campaignId: string | null;
  active: boolean;
};

export type VicidialStatus = {
  /** vicidial_statuses.status / campaign statuses status code. */
  status: string;
  statusName: string | null;
  /** Scope: system-wide or campaign-specific. */
  scope: "system" | "campaign";
  campaignId: string | null;
  selectable: boolean;
  human: boolean | null;
  sale: boolean | null;
  dnc: boolean | null;
  scheduledCallback: boolean | null;
};

export type VicidialPauseCode = {
  pauseCode: string;
  pauseCodeName: string | null;
  campaignId: string | null;
  billable: string | null;
};

/* ------------------------- Callback / script / media ---------------------- */

export type VicidialCallback = {
  callbackId: string;
  leadId: string;
  campaignId: string | null;
  user: string | null;
  callbackTime: string | null;
  recipient: string | null;
  status: string | null;
  comments: string | null;
};

export type VicidialScript = {
  scriptId: string;
  scriptName: string | null;
  active: boolean;
  /** Raw script HTML is fetched separately and sanitized before render. */
};

export type VicidialRecording = {
  recordingId: string;
  leadId: string | null;
  user: string | null;
  startTime: string | null;
  seconds: number | null;
  /** Signed/proxied URL only — never a raw filesystem path. */
  playbackUrl: string | null;
};

export type VicidialTransferTarget = {
  kind: "ingroup" | "agent" | "external" | "conference";
  id: string;
  label: string;
};

export type VicidialConference = {
  conferenceId: string;
  serverIp: string;
  extension: string | null;
  inUse: boolean;
};
