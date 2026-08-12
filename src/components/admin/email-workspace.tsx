import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bot, CheckCircle2, Edit3, Link2, Loader2, Mail, Send, Trash2, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, PageHeader, Pill } from "./module-primitives";
import {
  confirmAndSendEmail,
  createEmailDraft,
  discardEmailDraft,
  disconnectEmailAccount,
  generateEmailDraft,
  getEmailWorkspace,
} from "@/lib/email/email.functions";
import type { EmailDraft, EmailSurface } from "@/services/email/contracts";
import { consumeEmailOAuthFeedback } from "@/lib/email/oauth-feedback";

function addresses(value: string) {
  return value
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean)
    .map((email) => ({ email }));
}

export function EmailWorkspace({
  surface = "admin",
  entityIds,
}: {
  surface?: EmailSurface;
  entityIds?: { leadId?: string; contactId?: string; customerId?: string; opportunityId?: string };
} = {}) {
  const queryClient = useQueryClient();
  const workspaceFn = useServerFn(getEmailWorkspace);
  const disconnectFn = useServerFn(disconnectEmailAccount);
  const draftFn = useServerFn(createEmailDraft);
  const sendFn = useServerFn(confirmAndSendEmail);
  const discardFn = useServerFn(discardEmailDraft);
  const aiFn = useServerFn(generateEmailDraft);
  const workspace = useQuery({
    queryKey: ["email", "workspace"],
    queryFn: () => workspaceFn({ data: { surface, entityIds } }),
    retry: false,
  });
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [aiInstruction, setAiInstruction] = useState("");
  const [draftId, setDraftId] = useState<string | undefined>();
  const [pending, setPending] = useState<(EmailDraft & { confirmationToken: string }) | null>(null);
  const connected = workspace.data?.connections ?? [];
  const crmContext = workspace.data?.crmContext ?? entityIds;
  const defaultConnection = connected.find((item) => item.status === "connected");
  const error = workspace.error instanceof Error ? workspace.error.message : null;
  useEffect(() => {
    if (!to && workspace.data?.crmContext?.email) setTo(workspace.data.crmContext.email);
  }, [to, workspace.data?.crmContext]);
  useEffect(() => {
    const feedback = consumeEmailOAuthFeedback(window.location.search);
    if (!feedback.success && !feedback.error) return;
    if (feedback.success) toast.success(feedback.success);
    if (feedback.error) toast.error(feedback.error);
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${feedback.cleanedSearch}${window.location.hash}`,
    );
  }, []);

  const save = useMutation({
    mutationFn: (requireConfirmation: boolean) =>
      draftFn({
        data: {
          connectionId: defaultConnection?.id,
          surface,
          draftId,
          to: addresses(to),
          cc: addresses(cc),
          bcc: addresses(bcc),
          subject,
          bodyText,
          crmContext,
          requireConfirmation,
        },
      }),
    onSuccess: (draft) => {
      void queryClient.invalidateQueries({ queryKey: ["email", "workspace"] });
      setDraftId(draft.id);
      if (draft.confirmationToken)
        setPending({ ...draft, confirmationToken: draft.confirmationToken });
      else {
        setPending(null);
        toast.success("Email draft saved");
      }
    },
    onError: (cause) =>
      toast.error(cause instanceof Error ? cause.message : "Unable to save draft"),
  });
  const send = useMutation({
    mutationFn: () =>
      pending
        ? sendFn({
            data: { surface, draftId: pending.id, confirmationToken: pending.confirmationToken },
          })
        : Promise.reject(new Error("Confirmation required")),
    onSuccess: () => {
      setPending(null);
      setDraftId(undefined);
      setTo("");
      setCc("");
      setBcc("");
      setSubject("");
      setBodyText("");
      toast.success("Email sent");
      void queryClient.invalidateQueries({ queryKey: ["email", "workspace"] });
    },
    onError: (cause) => toast.error(cause instanceof Error ? cause.message : "Email was not sent"),
  });
  const ai = useMutation({
    mutationFn: () => {
      const recipient = addresses(to)[0];
      if (!recipient) throw new Error("Enter a recipient before drafting");
      return aiFn({
        data: {
          instruction: aiInstruction || "Write a concise follow-up email.",
          surface,
          recipient,
          crmContext,
          tone: "professional",
        },
      });
    },
    onSuccess: (result) => {
      setSubject(result.subject);
      setBodyText(result.bodyText);
      toast.success("Draft generated — review before sending");
    },
    onError: (cause) => toast.error(cause instanceof Error ? cause.message : "AI drafting failed"),
  });
  const disconnect = useMutation({
    mutationFn: (connectionId: string) => disconnectFn({ data: { surface, connectionId } }),
    onSuccess: (result) => {
      if (result.remoteRevoked) toast.success(result.message);
      else toast.warning(result.message);
      void queryClient.invalidateQueries({ queryKey: ["email", "workspace"] });
    },
    onError: (cause) => toast.error(cause instanceof Error ? cause.message : "Disconnect failed"),
  });
  const discard = useMutation({
    mutationFn: (id: string) => discardFn({ data: { surface, draftId: id } }),
    onSuccess: (_, id) => {
      if (draftId === id) clearComposer();
      void queryClient.invalidateQueries({ queryKey: ["email", "workspace"] });
      toast.success("Draft discarded");
    },
    onError: (cause) =>
      toast.error(cause instanceof Error ? cause.message : "Unable to discard draft"),
  });

  function clearComposer() {
    setPending(null);
    setDraftId(undefined);
    setTo("");
    setCc("");
    setBcc("");
    setSubject("");
    setBodyText("");
  }

  function openDraft(item: EmailDraft) {
    setPending(null);
    setDraftId(item.id);
    setTo(item.to.map((x) => x.email).join(", "));
    setCc(item.cc?.map((x) => x.email).join(", ") ?? "");
    setBcc(item.bcc?.map((x) => x.email).join(", ") ?? "");
    setSubject(item.subject);
    setBodyText(item.bodyText);
  }

  const recent = useMemo(() => workspace.data?.activities ?? [], [workspace.data]);
  if (workspace.isLoading)
    return (
      <div className="flex items-center gap-2 p-8 text-cc-muted">
        <Loader2 className="size-4 animate-spin" /> Loading email workspace…
      </div>
    );
  if (error)
    return (
      <Panel title="Email unavailable">
        <p className="text-sm text-red-400">{error}</p>
      </Panel>
    );

  return (
    <>
      <PageHeader
        title="Email"
        description="Connect your own mailbox, compose with CRM context, and send only after explicit confirmation."
      />
      {!defaultConnection ? (
        <Panel title="Connect your email" className="max-w-3xl">
          {connected.length ? (
            <div className="mb-4 space-y-2">
              {connected.map((item) => (
                <div key={item.id} className="rounded-lg border border-red-400/25 bg-red-400/5 p-3">
                  <div className="flex items-center gap-2 text-[12.5px] text-cc-text">
                    <Mail className="size-4" /> {item.mailboxEmail}
                    <Pill label={item.status} tone="red" />
                  </div>
                  {item.lastError ? (
                    <p className="mt-1 text-[11.5px] text-red-300">{item.lastError}</p>
                  ) : null}
                </div>
              ))}
              <p className="text-[12px] text-cc-muted">
                Reconnect Google to restore a healthy mailbox connection.
              </p>
            </div>
          ) : null}
          <p className="mb-5 text-[12.5px] text-cc-muted">
            Artemis uses provider OAuth. Your Google or Microsoft password is never shared with
            Artemis.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <ProviderButton
              name="Google"
              href={`/api/email/oauth/google/start?return=${surface === "agent" ? "/email" : "/admin/email"}`}
              available={workspace.data?.availability.google ?? false}
              reconnect={connected.some((item) => item.provider === "google")}
            />
            <ProviderButton
              name="Microsoft"
              href={`/api/email/oauth/microsoft/start?return=${surface === "agent" ? "/email" : "/admin/email"}`}
              available={workspace.data?.availability.microsoft ?? false}
            />
          </div>
        </Panel>
      ) : (
        <div className="space-y-4">
          <Panel title="Connected mailbox">
            <div className="grid gap-2">
              {connected.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-cc-border-soft bg-cc-panel-2 p-3"
                >
                  <Mail className="size-4 text-cc-violet" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] text-cc-text">
                      {item.mailboxName || item.mailboxEmail}
                    </div>
                    <div className="text-[11.5px] text-cc-muted">
                      {item.mailboxEmail} · {item.provider} · Last sync{" "}
                      {item.lastSyncAt ? new Date(item.lastSyncAt).toLocaleString() : "pending"}
                    </div>
                  </div>
                  <Pill label={item.status} tone={item.status === "connected" ? "green" : "red"} />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => disconnect.mutate(item.id)}
                    disabled={disconnect.isPending}
                  >
                    <Unplug className="size-3.5" /> Disconnect
                  </Button>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Drafts">
            <div className="space-y-2">
              {workspace.data?.drafts.length ? (
                workspace.data.drafts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-lg border border-cc-border-soft bg-cc-panel-2 p-3"
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => openDraft(item)}
                    >
                      <div className="truncate text-[12.5px] text-cc-text">
                        {item.subject || "Untitled draft"}
                      </div>
                      <div className="truncate text-[11px] text-cc-muted">
                        {item.to.map((x) => x.email).join(", ")}
                      </div>
                    </button>
                    <Button variant="outline" size="sm" onClick={() => openDraft(item)}>
                      <Edit3 className="size-3.5" /> Open
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => discard.mutate(item.id)}
                      disabled={discard.isPending}
                    >
                      <Trash2 className="size-3.5" /> Discard
                    </Button>
                  </div>
                ))
              ) : (
                <p className="py-4 text-center text-[12px] text-cc-muted">No saved drafts.</p>
              )}
            </div>
          </Panel>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Panel title="Compose">
              <div className="grid gap-3">
                <Input
                  aria-label="To"
                  placeholder="To — name@example.com"
                  value={to}
                  disabled={Boolean(pending)}
                  onChange={(event) => setTo(event.target.value)}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    aria-label="CC"
                    placeholder="CC"
                    value={cc}
                    disabled={Boolean(pending)}
                    onChange={(event) => setCc(event.target.value)}
                  />
                  <Input
                    aria-label="BCC"
                    placeholder="BCC"
                    value={bcc}
                    disabled={Boolean(pending)}
                    onChange={(event) => setBcc(event.target.value)}
                  />
                </div>
                <Input
                  aria-label="Subject"
                  placeholder="Subject"
                  value={subject}
                  disabled={Boolean(pending)}
                  onChange={(event) => setSubject(event.target.value)}
                />
                <textarea
                  aria-label="Email body"
                  className="min-h-56 rounded-md border border-input bg-transparent px-3 py-2 text-sm text-cc-text outline-none focus:ring-1 focus:ring-ring"
                  placeholder="Write your message…"
                  value={bodyText}
                  disabled={Boolean(pending)}
                  onChange={(event) => setBodyText(event.target.value)}
                />
                <div className="rounded-lg border border-cc-border-soft bg-cc-panel-2 p-3">
                  <div className="mb-2 flex items-center gap-2 text-[12px] font-medium text-cc-text">
                    <Bot className="size-4 text-cc-violet" /> Artemis AI Draft
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Follow up based on our conversation…"
                      value={aiInstruction}
                      disabled={Boolean(pending)}
                      onChange={(event) => setAiInstruction(event.target.value)}
                    />
                    <Button
                      variant="outline"
                      onClick={() => ai.mutate()}
                      disabled={ai.isPending || Boolean(pending)}
                    >
                      {ai.isPending ? <Loader2 className="size-4 animate-spin" /> : "Draft"}
                    </Button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      "Improve writing",
                      "Shorten",
                      "Professional",
                      "Friendly",
                      "Follow up",
                      "Summarize context",
                    ].map((label) => (
                      <button
                        type="button"
                        key={label}
                        onClick={() => setAiInstruction(label)}
                        disabled={Boolean(pending)}
                        className="rounded-full border border-cc-border-soft px-2.5 py-1 text-[10.5px] text-cc-muted hover:text-cc-text"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => (draftId ? discard.mutate(draftId) : clearComposer())}
                  >
                    Discard
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => save.mutate(false)}
                    disabled={save.isPending || Boolean(pending)}
                  >
                    Save draft
                  </Button>
                  <Button
                    onClick={() => save.mutate(true)}
                    disabled={save.isPending || Boolean(pending)}
                  >
                    <Send className="size-4" /> Review &amp; send
                  </Button>
                </div>
                {pending ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-cc-amber/30 bg-cc-amber/10 p-4"
                  >
                    <div className="flex items-center gap-2 text-[13px] font-medium text-cc-text">
                      <CheckCircle2 className="size-4 text-cc-amber" /> Confirm this email
                    </div>
                    <p className="mt-1 text-[12px] text-cc-muted">
                      Artemis has locked this exact snapshot. It will send to{" "}
                      {pending.to.map((x) => x.email).join(", ")} with subject “{pending.subject}”.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button onClick={() => send.mutate()} disabled={send.isPending}>
                        {send.isPending ? <Loader2 className="size-4 animate-spin" /> : "Send it"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => save.mutate(false)}
                        disabled={save.isPending}
                      >
                        Keep editing
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            </Panel>
            <Panel title="Recent email activity">
              <div className="space-y-2">
                {recent.length ? (
                  recent.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-cc-border-soft bg-cc-panel-2 p-3"
                    >
                      <div className="truncate text-[12.5px] text-cc-text">{item.subject}</div>
                      <div className="mt-1 truncate text-[11px] text-cc-muted">
                        {item.recipients.map((x: { email: string }) => x.email).join(", ")}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <Pill
                          label={item.sendResult}
                          tone={item.sendResult === "sent" ? "green" : "red"}
                        />
                        <span className="text-[10.5px] text-cc-muted">
                          {new Date(item.occurredAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-[12px] text-cc-muted">
                    Sent email will appear here and on linked CRM timelines.
                  </p>
                )}
              </div>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}

function ProviderButton({
  name,
  href,
  available,
  reconnect = false,
}: {
  name: string;
  href: string;
  available: boolean;
  reconnect?: boolean;
}) {
  return (
    <a
      href={available ? href : undefined}
      aria-disabled={!available}
      className={`flex items-center gap-3 rounded-xl border border-cc-border-soft bg-cc-panel-2 p-4 ${available ? "hover:border-cc-violet/50" : "cursor-not-allowed opacity-50"}`}
    >
      <span className="grid size-10 place-items-center rounded-lg bg-cc-violet/10 text-cc-violet">
        <Link2 className="size-4" />
      </span>
      <span>
        <span className="block text-[13px] font-medium text-cc-text">
          {reconnect ? `Reconnect ${name}` : `Connect ${name}`}
        </span>
        <span className="block text-[11.5px] text-cc-muted">
          {available ? "Authorize securely with OAuth" : "Provider configuration required"}
        </span>
      </span>
    </a>
  );
}
