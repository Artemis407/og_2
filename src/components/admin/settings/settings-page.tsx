import { useState } from "react";
import {
  ArrowRight,
  Bot,
  Check,
  Download,
  Headphones,
  HelpCircle,
  PhoneCall,
  Plug,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UsersRound,
} from "lucide-react";

import { AdminLink } from "@/components/admin/admin-link";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ARTEMIS_REALTIME_VOICES,
  isArtemisRealtimeVoice,
  type ArtemisRealtimeVoice,
} from "@/lib/artemis-ai/voice-config";
import { cn } from "@/lib/utils";

const VOICE_STORAGE_KEY = "artemis.voice";

function readVoicePreference(): ArtemisRealtimeVoice {
  if (typeof window === "undefined") return "marin";
  const stored = window.localStorage.getItem(VOICE_STORAGE_KEY);
  return stored && isArtemisRealtimeVoice(stored) ? stored : "marin";
}

function ComingSoon() {
  return (
    <span className="shrink-0 rounded-full border border-cc-border-soft bg-white/[0.035] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-cc-muted">
      Coming Soon
    </span>
  );
}

function IconTile({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-[11px] border border-cc-violet/25 bg-cc-violet/10 text-cc-violet">
      {children}
    </span>
  );
}

type SettingsCardProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  children?: React.ReactNode;
  to?: string;
  action?: string;
  planned?: boolean;
  className?: string;
};

export function SettingsCard({
  icon,
  title,
  description,
  children,
  to,
  action,
  planned = false,
  className,
}: SettingsCardProps) {
  const content = (
    <>
      <div className="flex items-start gap-3.5">
        <IconTile>{icon}</IconTile>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-cc-text">{title}</h3>
            {planned ? (
              <span className="ml-auto">
                <ComingSoon />
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-[12px] leading-5 text-cc-muted">{description}</p>
        </div>
      </div>
      {children}
      {to && action ? (
        <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[12px] font-semibold text-cc-violet">
          {action}{" "}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      ) : null}
    </>
  );

  const classes = cn(
    "group flex min-h-[210px] flex-col rounded-[16px] border border-cc-border bg-cc-panel p-5 shadow-[0_16px_36px_rgba(0,0,0,0.28)]",
    to &&
      "cursor-pointer transition-[border-color,background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-cc-violet/40 hover:bg-cc-panel-2/70 hover:shadow-[0_18px_42px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/70 focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg",
    className,
  );

  return to ? (
    <AdminLink to={to} className={classes} aria-label={`${action}: ${title}`}>
      {content}
    </AdminLink>
  ) : (
    <section className={classes}>{content}</section>
  );
}

function SettingsRow({
  icon,
  title,
  description,
  to,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  to?: string;
}) {
  const content = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-cc-border-soft bg-black/20 text-cc-muted transition-colors group-hover/row:text-cc-violet">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-medium text-cc-text">{title}</span>
        <span className="mt-0.5 block text-[11.5px] leading-4 text-cc-muted">{description}</span>
      </span>
      {to ? (
        <ArrowRight className="size-4 shrink-0 text-cc-muted transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-cc-violet" />
      ) : (
        <ComingSoon />
      )}
    </>
  );

  const className = cn(
    "group/row flex items-center gap-3 rounded-[12px] border border-cc-border-soft bg-cc-panel-2/70 px-3.5 py-3",
    to &&
      "transition-colors hover:border-cc-violet/35 hover:bg-cc-violet/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/70",
  );

  return to ? (
    <AdminLink to={to} className={className}>
      {content}
    </AdminLink>
  ) : (
    <div className={className}>{content}</div>
  );
}

export function VoicePreferenceCard() {
  const [voice, setVoice] = useState<ArtemisRealtimeVoice>(readVoicePreference);
  const [savedVoice, setSavedVoice] = useState<ArtemisRealtimeVoice>(readVoicePreference);
  const [error, setError] = useState<string | null>(null);

  const savePreference = () => {
    setError(null);
    try {
      window.localStorage.setItem(VOICE_STORAGE_KEY, voice);
      setSavedVoice(voice);
    } catch {
      setError("Artemis could not save this preference in your browser. Please try again.");
    }
  };

  const hasChanges = voice !== savedVoice;

  return (
    <SettingsCard
      icon={<Bot className="size-[18px]" />}
      title="AI & Voice"
      description="Choose the realtime voice Artemis uses for AI-assisted calling experiences."
      className="min-h-[250px]"
    >
      <div className="mt-5 rounded-[12px] border border-cc-border-soft bg-cc-panel-2/70 p-3.5">
        <label className="cc-label mb-2 block" htmlFor="realtime-voice">
          Realtime Voice
        </label>
        <Select value={voice} onValueChange={(value) => setVoice(value as ArtemisRealtimeVoice)}>
          <SelectTrigger
            id="realtime-voice"
            className="h-10 border-cc-border-soft bg-black/20 text-[12.5px] text-cc-text focus:ring-cc-violet/60"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-cc-border-soft bg-cc-panel-2 text-cc-text">
            {ARTEMIS_REALTIME_VOICES.map((option) => (
              <SelectItem
                key={option}
                value={option}
                className="capitalize focus:bg-cc-violet/15 focus:text-cc-text"
              >
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="min-h-4 text-[10.5px] text-cc-muted" aria-live="polite">
            {!hasChanges && !error ? (
              <span className="inline-flex items-center gap-1">
                <Check className="size-3 text-cc-green" /> Preference saved
              </span>
            ) : null}
          </span>
          <Button
            type="button"
            size="sm"
            disabled={!hasChanges}
            onClick={savePreference}
            className="bg-cc-violet text-white shadow-none hover:bg-cc-violet/85 focus-visible:ring-cc-violet/70"
          >
            Save Preference
          </Button>
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] leading-4 text-red-300"
          >
            {error}
          </p>
        ) : null}
      </div>
    </SettingsCard>
  );
}

export function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-[1280px] pb-3">
      <header className="mb-7 border-b border-cc-border-soft pb-6">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-cc-violet">
          <Sparkles className="size-3.5" /> Organization controls
        </div>
        <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.035em] text-cc-text sm:text-[32px]">
          Settings
        </h2>
        <p className="mt-2 max-w-3xl text-[13px] leading-5 text-cc-muted">
          Manage your organization, integrations, AI preferences, data, and Call Center
          configuration.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <section className="rounded-[18px] border border-cc-violet/30 bg-[linear-gradient(145deg,rgba(139,92,246,0.12),rgba(11,13,21,0.96)_42%)] p-5 shadow-[0_20px_48px_rgba(0,0,0,0.38)] lg:col-span-2 xl:row-span-2">
          <div className="flex items-start gap-3.5">
            <IconTile>
              <PhoneCall className="size-[18px]" />
            </IconTile>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-cc-violet">
                Campaign readiness
              </p>
              <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-cc-text">
                Call Center Settings
              </h3>
              <p className="mt-1.5 max-w-2xl text-[12px] leading-5 text-cc-muted">
                Configure calling policies, campaign defaults, telephony, and organization-wide Call
                Center controls.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <SettingsRow
              icon={<ShieldCheck className="size-4" />}
              title="Calling Policies"
              description="Set your organization's calling strategy and defaults for campaigns."
            />
            <SettingsRow
              icon={<SlidersHorizontal className="size-4" />}
              title="Campaign Defaults"
              description="Standardize campaign-level configuration across the organization."
            />
            <SettingsRow
              icon={<Headphones className="size-4" />}
              title="Caller ID / Telephony"
              description="Manage the communications providers used by Artemis."
              to="/admin/settings/providers"
            />
            <SettingsRow
              icon={<PhoneCall className="size-4" />}
              title="Provisioning & Number Ranges"
              description="Control number provisioning and organization ranges."
            />
          </div>
        </section>

        <VoicePreferenceCard />

        <SettingsCard
          icon={<Download className="size-[18px]" />}
          title="Data Export"
          description="Export authorized Artemis business data for reporting, backup, migration, or review."
          planned
        />

        <SettingsCard
          icon={<UsersRound className="size-[18px]" />}
          title="Members"
          description="Manage accounts, roles, permissions, invitations, and organization access."
          to="/admin/team"
          action="Manage Members"
        />

        <SettingsCard
          icon={<Plug className="size-[18px]" />}
          title="Integrations"
          description="Connect and manage the services your organization uses with Artemis."
          to="/admin/integrations"
          action="Manage Integrations"
        />

        <SettingsCard
          icon={<Settings2 className="size-[18px]" />}
          title="Advanced Settings"
          description="Advanced configuration, policy administration, and system controls."
          planned
        />
      </div>

      <section className="mt-4 flex flex-col gap-4 rounded-[16px] border border-cc-border bg-cc-panel px-5 py-4 shadow-[0_16px_36px_rgba(0,0,0,0.25)] sm:flex-row sm:items-center">
        <IconTile>
          <HelpCircle className="size-[18px]" />
        </IconTile>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold text-cc-text">Need help?</h3>
          <p className="mt-1 text-[12px] leading-5 text-cc-muted">
            Find setup guides and best practices in the Artemis Knowledge Center.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-[9px] border border-cc-border-soft bg-cc-panel-2 px-3 py-2 text-[11px] font-medium text-cc-muted">
          Open Knowledge Center <ComingSoon />
        </span>
      </section>
    </div>
  );
}
