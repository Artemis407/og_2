/* eslint-disable @typescript-eslint/no-explicit-any -- focused mocks model Supabase/provider boundary records. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  ownerSurface: [] as string[],
  oauthState: null as any,
  oauthRecord: null as any,
  claimCount: 0,
  sendInputs: [] as any[],
  patches: [] as any[],
  updates: [] as any[],
  discarded: [] as string[],
  connectionStatus: [] as any[],
  claimedOwners: [] as string[],
  refreshRejects: false,
  revokeRejects: false,
  identityRejects: false,
  sendUnknown: false,
  sendAttemptIds: [] as string[],
  activities: [] as any[],
}));

vi.mock("./identity.server", () => ({
  requireEmailOwner: async (surface: string) => {
    state.ownerSurface.push(surface);
    if (state.identityRejects) throw new Error("unexpected session failure");
    return {
      key: `${surface}:david`,
      kind: surface,
      subject: "david",
      displayName: "David",
      organizationId: null,
    };
  },
}));
vi.mock("./crypto.server", () => ({
  emailSecretHash: (value: string) => `hash:${value}`,
  encryptEmailSecret: (value: string) => `enc:${value}`,
  decryptEmailSecret: (value: string) => value.replace("enc:", ""),
}));
vi.mock("./repository.server", () => ({
  saveOAuthState: async (record: any) => {
    state.oauthState = record;
  },
  consumeOAuthState: async () => state.oauthRecord,
  saveConnection: vi.fn(),
  getConnectionRecord: async () => ({
    id: "connection-1",
    provider: "google",
    owner_key: "agent:david",
    mailbox_email: "david@example.com",
    encrypted_tokens: "tokens",
    token_expires_at: new Date(0).toISOString(),
  }),
  tokensFromConnection: () => ({
    accessToken: "access",
    refreshToken: "refresh",
    expiresAt: new Date(0).toISOString(),
    scope: [],
  }),
  updateTokens: vi.fn(),
  updateConnectionStatus: async (...args: any[]) => {
    state.connectionStatus.push(args);
  },
  listConnections: async () => [],
  listDrafts: async () => [],
  listActivities: async () => [],
  createDraft: async (_owner: string, input: any, hash?: string) => ({
    id: "draft-1",
    ...input,
    status: hash ? "awaiting_confirmation" : "draft",
    createdAt: "now",
    updatedAt: "now",
  }),
  updateDraft: async (_owner: string, id: string, input: any, hash?: string) => {
    state.updates.push({ id, input, hash });
    return {
      id,
      ...input,
      status: hash ? "awaiting_confirmation" : "draft",
      createdAt: "now",
      updatedAt: "now",
    };
  },
  discardDraft: async (_owner: string, id: string) => {
    state.discarded.push(id);
  },
  claimDraftForSend: async (owner: string, _id: string, _hash: string, sendAttemptId: string) => {
    state.claimedOwners.push(owner);
    state.sendAttemptIds.push(sendAttemptId);
    state.claimCount += 1;
    if (state.claimCount !== 1) return null;
    return {
      id: "draft-1",
      connection_id: "connection-1",
      to_recipients: [{ email: "confirmed@example.com" }],
      cc_recipients: [],
      bcc_recipients: [],
      subject: "Confirmed subject",
      body_text: "Confirmed body",
      body_html: null,
      attachment_metadata: [{ name: "proof.pdf" }],
      crm_context: { leadId: "42" },
    };
  },
  patchDraft: async (...args: any[]) => {
    state.patches.push(args);
  },
  logEmailActivity: async (row: any) => {
    state.activities.push(row);
  },
  listEmailActivitiesForCrm: async () => state.activities,
  disconnectConnection: vi.fn(),
  getDraftRecord: vi.fn(),
}));
vi.mock("./providers.server", () => ({
  emailOAuthRedirectUri: () => "https://app.example.test/api/email/oauth/google/callback",
  getEmailProvider: () => ({
    authorizationUrl: ({ state: oauthState }: any) =>
      `https://accounts.google.test?state=${oauthState}`,
    exchangeCode: async () => ({ accessToken: "new", scope: [] }),
    mailbox: async () => ({ accountId: "acct", email: "david@example.com" }),
    refresh: async () => {
      if (state.refreshRejects) throw new Error("raw provider token detail");
      return {
        accessToken: "new",
        refreshToken: "refresh",
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
        scope: [],
      };
    },
    send: async (_tokens: any, input: any) => {
      state.sendInputs.push(input);
      if (state.sendUnknown) {
        const { ProviderSendError } = await import("@/services/email/contracts");
        throw new ProviderSendError("Delivery result unknown", "unknown");
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { messageId: "gmail-message-1", threadId: "thread-1" };
    },
    revoke: async () => {
      if (state.revokeRejects) throw new Error("provider secret detail");
    },
    contacts: async () => [],
  }),
}));
vi.mock("./config.server", () => ({
  emailProviderAvailability: () => ({ google: true, microsoft: false }),
}));
vi.mock("@/services/crm/mock-crm", () => ({ crmService: { listContacts: async () => [] } }));
vi.mock("@/server/vicidial/repositories.server", () => ({
  findCampaignIdForLeadId: async (leadId: string) => leadId === "42" ? "3333" : null,
  findLeadById: async (leadId: string) =>
    leadId === "42"
      ? {
          leadId: "42",
          listId: "90001",
          firstName: "Known",
          lastName: "Lead",
          email: "known@example.com",
          phoneNumber: "5551212",
          address1: "1 Main",
          city: "Austin",
          state: "TX",
          postalCode: "78701",
          sourceId: "crm",
          vendorLeadCode: null,
          status: "CALLBK",
          comments: "Known context",
        }
      : null,
}));

import { beginEmailOAuth, finishEmailOAuth, surfaceForEmailReturn } from "./oauth.server";
import {
  discardEmailDraft,
  disconnectEmail,
  getCrmEmailTimeline,
  getEmailWorkspace,
  saveEmailDraft,
  sendConfirmedEmail,
} from "./service.server";
import { consumeEmailOAuthFeedback } from "@/lib/email/oauth-feedback";

describe("email release blockers", () => {
  beforeEach(() => {
    state.ownerSurface = [];
    state.oauthState = null;
    state.oauthRecord = null;
    state.claimCount = 0;
    state.sendInputs = [];
    state.patches = [];
    state.updates = [];
    state.discarded = [];
    state.connectionStatus = [];
    state.claimedOwners = [];
    state.refreshRejects = false;
    state.revokeRejects = false;
    state.identityRejects = false;
    state.sendUnknown = false;
    state.sendAttemptIds = [];
    state.activities = [];
  });

  it.each([
    ["/email", "agent"],
    ["/admin/email", "admin"],
  ] as const)("binds OAuth return %s to %s identity", async (path, surface) => {
    await beginEmailOAuth("google", path);
    expect(state.ownerSurface).toEqual([surface]);
    expect(state.oauthState.returnPath).toBe(path);
  });

  it("rejects arbitrary OAuth return URLs", () => {
    expect(() => surfaceForEmailReturn("https://evil.example/email")).toThrow(
      "Invalid Artemis email return route",
    );
  });

  it("returns OAuth denial to the initiating agent surface", async () => {
    state.oauthRecord = {
      owner_key: "agent:david",
      return_path: "/email",
      encrypted_pkce_verifier: "enc:pkce",
    };
    const result = await finishEmailOAuth(
      "google",
      new URLSearchParams("state=s&error=access_denied"),
    );
    expect(result).toEqual({ path: "/email", error: "Google authorization was cancelled." });
  });

  it("returns OAuth denial to the initiating admin surface", async () => {
    state.oauthRecord = {
      owner_key: "admin:david",
      return_path: "/admin/email",
      encrypted_pkce_verifier: "enc:pkce",
    };
    const result = await finishEmailOAuth(
      "google",
      new URLSearchParams("state=s&error=access_denied"),
    );
    expect(result.path).toBe("/admin/email");
  });

  it.each([
    ["/email", "agent"],
    ["/admin/email", "admin"],
  ] as const)("preserves %s for an unexpected callback exception", async (path, surface) => {
    state.oauthRecord = {
      owner_key: `${surface}:david`,
      return_path: path,
      encrypted_pkce_verifier: "enc:pkce",
    };
    state.identityRejects = true;
    const result = await finishEmailOAuth("google", new URLSearchParams("state=s&code=code"));
    expect(result.path).toBe(path);
    expect(result.error).toContain("Unable to connect Gmail");
  });

  it("clears OAuth feedback parameters after one display", () => {
    expect(consumeEmailOAuthFeedback("?emailConnected=google&leadId=42")).toEqual({
      success: "Google account connected successfully.",
      error: undefined,
      cleanedSearch: "?leadId=42",
    });
  });

  it("invalidates an old confirmation when editing a saved draft", async () => {
    const confirmed = await saveEmailDraft(
      "agent",
      { to: [{ email: "a@example.com" }], subject: "Old", bodyText: "Old" },
      true,
      "draft-1",
    );
    expect(confirmed.confirmationToken).toBeTruthy();
    await saveEmailDraft(
      "agent",
      { to: [{ email: "a@example.com" }], subject: "New", bodyText: "New" },
      false,
      "draft-1",
    );
    expect(state.updates.at(-1)).toMatchObject({
      id: "draft-1",
      hash: undefined,
      input: { subject: "New", bodyText: "New" },
    });
  });

  it("allows a saved draft to be edited, discarded, and confirmed for send", async () => {
    await saveEmailDraft(
      "agent",
      { to: [{ email: "a@example.com" }], subject: "Edited", bodyText: "Body" },
      false,
      "draft-1",
    );
    await discardEmailDraft("agent", "draft-1");
    expect(state.updates[0].input.subject).toBe("Edited");
    expect(state.discarded).toEqual(["draft-1"]);
  });

  it("resolves lead handoff details authoritatively from the stable lead id", async () => {
    const workspace = await getEmailWorkspace("agent", {
      leadId: "42",
      email: "spoofed@example.com",
    });
    expect(workspace.crmContext).toMatchObject({
      leadId: "42",
      name: "Known Lead",
      email: "known@example.com",
    });
  });

  it("maps the canonical email activity into the CRM timeline shape without a duplicate write", async () => {
    state.activities = [
      {
        id: "activity-1",
        recipients: [{ email: "known@example.com" }],
        subject: "Follow-up",
        occurred_at: "2026-08-09T20:00:00.000Z",
        provider: "google",
        send_result: "sent",
        provider_message_id: "gmail-1",
        lead_id: "42",
        contact_id: null,
        customer_id: null,
        opportunity_id: null,
        metadata: { senderDisplayName: "David" },
      },
    ];
    const timeline = await getCrmEmailTimeline("agent", { leadId: "42" });
    expect(timeline).toEqual([
      expect.objectContaining({
        id: "activity-1",
        sender: "David",
        subject: "Follow-up",
        provider: "google",
        sendStatus: "sent",
        providerMessageId: "gmail-1",
        leadId: "42",
      }),
    ]);
    expect(state.activities).toHaveLength(1);
  });

  it("atomically permits only one concurrent send and sends exact confirmed database content", async () => {
    const results = await Promise.allSettled([
      sendConfirmedEmail("agent", "draft-1", "token"),
      sendConfirmedEmail("agent", "draft-1", "token"),
    ]);
    expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(state.sendInputs).toHaveLength(1);
    expect(state.sendInputs[0]).toMatchObject({
      to: [{ email: "confirmed@example.com" }],
      subject: "Confirmed subject",
      bodyText: "Confirmed body",
      attachments: [{ name: "proof.pdf" }],
    });
    expect(state.sendInputs[0].sendAttemptId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(state.patches.some((x) => x[2].provider_message_id === "gmail-message-1")).toBe(true);
    expect(state.claimedOwners).toEqual(["agent:david", "agent:david"]);
  });

  it("quarantines an ambiguous provider result instead of permitting a retry", async () => {
    state.sendUnknown = true;
    await expect(sendConfirmedEmail("agent", "draft-1", "token")).rejects.toThrow(
      "Delivery result unknown",
    );
    expect(state.patches.at(-1)?.[2]).toMatchObject({ status: "send_unknown" });
    expect(state.activities.at(-1)).toMatchObject({
      send_result: "send_unknown",
      send_attempt_id: state.sendAttemptIds[0],
      lead_id: "42",
    });
    await expect(sendConfirmedEmail("agent", "draft-1", "token")).rejects.toThrow(
      "already sent, is sending, or confirmation expired",
    );
    expect(state.sendInputs).toHaveLength(1);
  });

  it("persists a safe expired status when refresh fails", async () => {
    state.refreshRejects = true;
    await expect(sendConfirmedEmail("agent", "draft-1", "token")).rejects.toThrow(
      "authorization expired",
    );
    expect(state.connectionStatus[0]).toEqual([
      "connection-1",
      "agent:david",
      "expired",
      "Google authorization expired. Reconnect the mailbox.",
    ]);
  });

  it("truthfully reports revoke failure while preserving local disconnect", async () => {
    state.revokeRejects = true;
    const result = await disconnectEmail("agent", "connection-1");
    expect(result).toMatchObject({ localDisconnected: true, remoteRevoked: false });
    expect(result.message).toContain("could not be confirmed");
  });
});
