import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Headphones, Loader2, PhoneCall, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  refreshVicidialCampaigns,
  vicidialAgentLogin,
  vicidialPhoneLogin,
} from "@/lib/vicidial/agent-session.functions";
import type { VicidialCampaignBlocker, VicidialCampaignDiscovery } from "@/lib/vicidial/contracts";
import type { VicidialCampaign, VicidialPhone } from "@/lib/vicidial/types";
import { useVicidialLoginCapabilities } from "@/lib/vicidial/use-vicidial-session";

/**
 * Real VICIdial agent sign-in, mirroring the verified native two-stage flow:
 *   Step 1 of 2 — Phone Connection (phone login + phone password)
 *   Step 2 of 2 — Agent Session   (agent id + password + campaign)
 *
 * No credential is persisted client-side, and technical details (server IP,
 * database host) are never displayed — Artemis derives them server-side.
 */
export function VicidialAgentLoginForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: capabilities, isLoading, isError } = useVicidialLoginCapabilities();

  const phoneLoginFn = useServerFn(vicidialPhoneLogin);
  const agentLoginFn = useServerFn(vicidialAgentLogin);
  const refreshCampaignsFn = useServerFn(refreshVicidialCampaigns);

  const [stage, setStage] = useState<1 | 2>(1);
  const [phone, setPhone] = useState<VicidialPhone | null>(null);

  const [phoneLogin, setPhoneLogin] = useState("");
  const [phonePassword, setPhonePassword] = useState("");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [campaignId, setCampaignId] = useState("");

  const [campaigns, setCampaigns] = useState<VicidialCampaign[]>([]);
  const [campaignNotice, setCampaignNotice] = useState<string | null>(null);
  const [campaignBlockers, setCampaignBlockers] = useState<VicidialCampaignBlocker[]>([]);
  const [error, setError] = useState<string | null>(null);

  const probeResolved = !isLoading && !isError && Boolean(capabilities);

  const applyDiscovery = (discovery: VicidialCampaignDiscovery) => {
    setCampaigns(discovery.permittedCampaigns);
    setCampaignNotice(discovery.message);
    setCampaignBlockers(discovery.diagnostics);
    if (discovery.permittedCampaigns.length === 1) {
      setCampaignId(discovery.permittedCampaigns[0]!.campaignId);
    }
  };

  const phoneStage = useMutation({
    mutationFn: (values: { phoneLogin: string; phonePassword: string }) =>
      phoneLoginFn({ data: values }),
    onSuccess: (result) => {
      // The phone password is discarded the moment stage 1 resolves.
      setPhonePassword("");
      if (result.ok) {
        setPhone(result.phone);
        setError(null);
        setStage(2);
        return;
      }
      setError(result.message);
    },
    onError: () => setError("Phone authentication is temporarily unavailable. Please try again."),
  });

  const agentStage = useMutation({
    mutationFn: (values: { user: string; password: string; campaignId?: string }) =>
      agentLoginFn({ data: { values } }),
    onSuccess: async (result) => {
      // The cockpit opens ONLY when VICIdial reports a real live-agent session.
      if (result.ok) {
        setPassword("");
        setError(null);
        applyDiscovery(result.campaignDiscovery);
        await queryClient.invalidateQueries({ queryKey: ["vicidial", "cockpit-bootstrap"] });
        navigate({ to: "/cockpit" });
        return;
      }
      if (result.reason === "phone_stage_required") {
        setStage(1);
        setPassword("");
      }
      if (result.campaignDiscovery) {
        applyDiscovery(result.campaignDiscovery);
      } else if (result.campaigns) {
        setCampaigns(result.campaigns);
      }
      // Campaign selection / operational failures keep the agent on step 2 with
      // their credentials intact so they can retry immediately.
      setError(result.message);
    },
    onError: () => setError("Sign-in is temporarily unavailable. Please try again."),
  });

  const refresh = useMutation({
    mutationFn: () => refreshCampaignsFn({ data: { user: user.trim(), password } }),
    onSuccess: (discovery) => applyDiscovery(discovery),
    onError: () => setCampaignNotice("Could not reach the campaign list. Please try again."),
  });

  const notice = isLoading
    ? "Checking telephony availability…"
    : isError
      ? "Could not reach the Artemis telephony service. Please retry in a moment."
      : (capabilities?.message ?? null);

  const canSubmitPhone =
    probeResolved &&
    phoneLogin.trim().length > 0 &&
    phonePassword.length > 0 &&
    !phoneStage.isPending;

  const canSubmitAgent =
    probeResolved && user.trim().length > 0 && password.length > 0 && !agentStage.isPending;

  const progress = phoneStage.isPending
    ? "Connecting phone"
    : agentStage.isPending
      ? "Joining agent session"
      : stage === 2
        ? "Phone registered"
        : "Authenticating";

  return (
    <div className="mt-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="label-caps">
          {stage === 1 ? "Step 1 of 2 · Phone Connection" : "Step 2 of 2 · Agent Session"}
        </span>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1 w-6 rounded-full bg-gold" />
          <span className={`h-1 w-6 rounded-full ${stage === 2 ? "bg-gold" : "bg-border"}`} />
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-panel-raised/55 px-3 py-2" aria-live="polite">
        <span className={`size-2 rounded-full ${phoneStage.isPending || agentStage.isPending ? "animate-pulse bg-gold" : stage === 2 ? "bg-live" : "bg-muted-foreground"}`} />
        <span className="text-[11.5px] text-foreground">{progress}</span>
        <span className="ml-auto font-instrument text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Secure connection</span>
      </div>

      {stage === 1 ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSubmitPhone) return;
            setError(null);
            phoneStage.mutate({ phoneLogin: phoneLogin.trim(), phonePassword });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="vicidial-phone-login" className="label-caps">
              Phone Login
            </Label>
            <Input
              id="vicidial-phone-login"
              name="phone-login"
              autoComplete="off"
              value={phoneLogin}
              onChange={(event) => setPhoneLogin(event.target.value)}
              className="h-11 bg-panel-raised"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vicidial-phone-password" className="label-caps">
              Phone Password
            </Label>
            <Input
              id="vicidial-phone-password"
              name="phone-password"
              type="password"
              autoComplete="off"
              value={phonePassword}
              onChange={(event) => setPhonePassword(event.target.value)}
              className="h-11 bg-panel-raised"
              required
            />
          </div>

          {error && (
            <p role="alert" className="text-[12px] text-destructive">
              {error}
            </p>
          )}

          {notice && !error && <p className="text-[12px] text-muted-foreground">{notice}</p>}

          <Button
            type="submit"
            disabled={!canSubmitPhone}
            className="h-12 w-full justify-between bg-gold text-primary-foreground hover:bg-gold-soft"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
              {phoneStage.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PhoneCall className="size-4" />
              )}
              {phoneStage.isPending ? "Connecting phone…" : "Continue"}
            </span>
            <ArrowRight className="size-4" />
          </Button>
        </form>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSubmitAgent) return;
            setError(null);
            agentStage.mutate({
              user: user.trim(),
              password,
              ...(campaignId ? { campaignId } : {}),
            });
          }}
        >
          {phone && (
            <p className="rounded-md border border-border bg-panel-raised/60 px-3 py-2 text-[11.5px] text-muted-foreground">
              Phone connected · extension <span className="text-foreground">{phone.extension}</span>
              {phone.protocol ? ` · ${phone.protocol}` : ""}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="vicidial-user" className="label-caps">
              Agent ID
            </Label>
            <Input
              id="vicidial-user"
              name="username"
              autoComplete="username"
              value={user}
              onChange={(event) => setUser(event.target.value)}
              className="h-11 bg-panel-raised"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vicidial-password" className="label-caps">
              Agent Password
            </Label>
            <Input
              id="vicidial-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 bg-panel-raised"
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="vicidial-campaign" className="label-caps">
                Campaign
              </Label>
              <button
                type="button"
                onClick={() => refresh.mutate()}
                disabled={refresh.isPending}
                className="flex items-center gap-1.5 font-instrument text-[10px] uppercase tracking-[0.09em] text-muted-foreground transition-colors hover:text-gold disabled:opacity-60"
              >
                <RefreshCw className={`size-3 ${refresh.isPending ? "animate-spin" : ""}`} />
                Refresh Campaign List
              </button>
            </div>
            <select
              id="vicidial-campaign"
              value={campaignId}
              onChange={(event) => setCampaignId(event.target.value)}
              disabled={campaigns.length === 0}
              className="h-11 w-full rounded-md border border-input bg-panel-raised px-3 text-[13px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              <option value="">
                {campaigns.length === 0 ? "No active campaigns available" : "Select a campaign"}
              </option>
              {campaigns.map((campaign) => (
                <option key={campaign.campaignId} value={campaign.campaignId}>
                  {campaign.campaignName
                    ? `${campaign.campaignName} (${campaign.campaignId})`
                    : campaign.campaignId}
                </option>
              ))}
            </select>
            {campaignNotice && (
              <p className="text-[11.5px] text-muted-foreground">{campaignNotice}</p>
            )}
            {campaigns.length === 0 && campaignBlockers.length > 0 && (
              <ul className="space-y-1 rounded-md border border-border bg-panel-raised/60 px-3 py-2">
                {campaignBlockers.slice(0, 4).map((blocker) => (
                  <li
                    key={`${blocker.campaignId}-${blocker.reason}`}
                    className="text-[11px] text-muted-foreground"
                  >
                    <span className="text-gold">{blocker.campaignName ?? blocker.campaignId}</span>{" "}
                    · {blocker.detail}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && (
            <p role="alert" className="text-[12px] text-destructive">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={!canSubmitAgent}
            className="h-12 w-full justify-between bg-gold text-primary-foreground hover:bg-gold-soft"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
              {agentStage.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Headphones className="size-4" />
              )}
              {agentStage.isPending ? "Starting session…" : "Start Session"}
            </span>
            <ArrowRight className="size-4" />
          </Button>

          <button
            type="button"
            onClick={() => {
              setStage(1);
              setError(null);
            }}
            className="w-full text-center font-instrument text-[10px] uppercase tracking-[0.09em] text-muted-foreground transition-colors hover:text-gold"
          >
            Back to phone connection
          </button>
        </form>
      )}
    </div>
  );
}
