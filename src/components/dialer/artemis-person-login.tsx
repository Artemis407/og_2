import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LogIn } from "lucide-react";

import {
  bootstrapArtemisDialer,
  establishVicidialLiveSession,
} from "@/lib/vicidial/agent-session.functions";
import { artemisSignIn, artemisSignUp } from "@/lib/auth/auth.functions";
import type { VicidialCampaign } from "@/lib/vicidial/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Person authentication; VICIdial user and current phone stay server-resolved. */
export function ArtemisPersonLogin() {
  const navigate = useNavigate();
  const bootstrap = useServerFn(bootstrapArtemisDialer);
  const establish = useServerFn(establishVicidialLiveSession);
  const login = useServerFn(artemisSignIn);
  const signup = useServerFn(artemisSignUp);
  const [creating, setCreating] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [campaigns, setCampaigns] = useState<VicidialCampaign[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function openCockpit(selectedCampaign: string) {
    const live = await establish({ data: { campaignId: selectedCampaign } });
    if (!live.ok) throw new Error(live.message);
    // The live agent is created PAUSED. No READY transition or dial action is
    // issued by login; the person explicitly controls that from the cockpit.
    navigate({ to: "/cockpit" });
  }

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const auth = creating
        ? await signup({ data: { email, password, displayName } })
        : await login({ data: { email, password } });
      if (!auth.ok) throw new Error(auth.message);
      if ("authenticated" in auth && !auth.authenticated) {
        setMessage(auth.message);
        return;
      }
      setPassword("");
      const result = await bootstrap();
      if (!result.ok) {
        if (result.reason === "mapping_missing") {
          navigate({ to: "/cockpit" });
          return;
        }
        throw new Error(result.message);
      }
      setCampaigns(result.campaigns);
      if (result.campaigns.length === 1) {
        await openCockpit(result.campaigns[0]!.campaignId);
      } else if (result.campaigns.length > 1) {
        setCampaignId(result.campaigns[0]!.campaignId);
        setMessage(`${result.message} Choose a campaign to finish connecting.`);
      } else {
        setMessage(`${result.message} No active campaign is assigned.`);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign-in is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-5 space-y-3" onSubmit={signIn}>
      <a
        href="/api/auth/google/start"
        className="flex h-12 w-full items-center justify-center gap-3 rounded-md border border-[#dadce0] bg-white px-4 text-sm font-medium text-[#3c4043] transition-colors hover:bg-[#f8f9fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          className="grid size-5 place-items-center rounded-full font-semibold text-[#4285f4]"
        >
          G
        </span>
        Sign in with Google
      </a>
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          or use password
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
      {creating && (
        <div className="space-y-1.5">
          <Label htmlFor="artemis-name" className="label-caps">
            Name
          </Label>
          <Input
            id="artemis-name"
            autoComplete="name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="artemis-email" className="label-caps">
          Email
        </Label>
        <Input
          id="artemis-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="artemis-password" className="label-caps">
          Password
        </Label>
        <Input
          id="artemis-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      {campaigns.length > 1 && (
        <div className="space-y-1.5">
          <Label htmlFor="artemis-campaign" className="label-caps">
            Campaign
          </Label>
          <select
            id="artemis-campaign"
            className="h-11 w-full rounded-md border border-input bg-panel-raised px-3 text-sm"
            value={campaignId}
            onChange={(event) => setCampaignId(event.target.value)}
          >
            {campaigns.map((campaign) => (
              <option key={campaign.campaignId} value={campaign.campaignId}>
                {campaign.campaignName || campaign.campaignId}
              </option>
            ))}
          </select>
        </div>
      )}
      {message && (
        <p role="status" className="text-[12px] text-muted-foreground">
          {message}
        </p>
      )}
      {campaigns.length > 1 ? (
        <Button
          type="button"
          className="artemis-cta h-12 w-full"
          disabled={busy || !campaignId}
          onClick={async () => {
            setBusy(true);
            try {
              await openCockpit(campaignId);
            } catch (error) {
              setMessage(error instanceof Error ? error.message : "Could not connect.");
              setBusy(false);
            }
          }}
        >
          {busy && <Loader2 className="size-4 animate-spin" />} Connect to campaign
        </Button>
      ) : (
        <Button
          type="submit"
          className="artemis-cta h-12 w-full"
          disabled={busy || !email.trim() || !password}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}{" "}
          {creating ? "Create Artemis account" : "Sign in to Artemis"}
        </Button>
      )}
      {campaigns.length === 0 && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setCreating((value) => !value);
            setMessage(null);
          }}
          className="w-full text-[12px] text-artemis-violet-bright transition-colors hover:text-artemis-violet hover:underline"
        >
          {creating ? "Already have an account? Sign in" : "New to Artemis? Create an account"}
        </button>
      )}
    </form>
  );
}
