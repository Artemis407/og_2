import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  AGENT,
  AI_SUMMARY,
  EMPTY_LEAD,
  APPOINTMENT_SLOTS,
  DEMO_TIMELINE,
  DEMO_TRANSCRIPT,
  DEFAULT_DEMO_ADDRESS,
  DISPOSITION_STAGE,
  LEADS,
  TERRITORY_REP,
  type DialingMode,
  type Disposition,
  type JourneyStage,
  type Lead,
  type Note,
  type TimelineEvent,
  type TimelineKind,
} from "./data";
import { deriveIntel, UNAVAILABLE_INTEL, type PropertyIntelExtended } from "./property-intel";
import { DEMO_DATA_ENABLED } from "./demo-mode";
import { useVicidialSession } from "@/lib/vicidial/session-context";
import { geocodeAddress, type SelectedProperty } from "./google-maps";
import { vicidialLeadToCockpitLead } from "@/lib/vicidial/runtime";

export type CallStatus = "idle" | "dialing" | "connected" | "ended";

export type TranscriptLine = {
  id: string;
  speaker: "Agent" | "Customer";
  text: string;
  at: string;
  highlighted?: boolean;
};

export type Appointment = {
  dateISO: string;
  dateLabel: string;
  time: string;
  rep: string;
};

export type LeadState = {
  stage: JourneyStage;
  disposition: Disposition | null;
  timeline: TimelineEvent[];
  notes: Note[];
  appointment: Appointment | null;
};

type PersistShape = Record<string, LeadState>;

const STORAGE_KEY = "artemis-dialer-state-v1";
const PREVIEW_STORAGE_KEY = "artemis-dialer-preview-state-v1";

/**
 * Leads available to the cockpit.
 *
 * Demo/preview fixtures are available ONLY when the caller explicitly opts in:
 * either an opted-in development build (`DEMO_DATA_ENABLED`) or the isolated
 * `/cockpit-preview` route. The authenticated production cockpit always starts
 * with no lead loaded until real VICIdial lead delivery is wired.
 */
export function activeLeadsFor(demoEnabled: boolean): Lead[] {
  return demoEnabled ? LEADS : [];
}

/** Real authenticated agent identity rendered by the cockpit chrome. */
export type AgentIdentity = {
  name: string;
  role: string;
  status: string;
  extension: string;
  campaign: string;
};

function clockLabel(d = new Date()) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function baseLeadState(lead: Lead, demoEnabled: boolean): LeadState {
  const seeded = demoEnabled && lead.id === LEADS[0]!.id;
  return {
    stage: lead.stage,
    disposition: null,
    timeline: seeded ? DEMO_TIMELINE : [],
    notes: seeded
      ? [
          {
            id: "n-demo",
            body: "Homeowner confirmed tile roof and asked about neighbor savings. Wants numbers before committing to a visit.",
            author: AGENT.name,
            at: "Apr 12 · 5:46 PM",
          },
        ]
      : [],
    appointment: null,
  };
}

function initialLeadStates(demoEnabled: boolean): PersistShape {
  return Object.fromEntries(
    activeLeadsFor(demoEnabled).map((l) => [l.id, baseLeadState(l, demoEnabled)]),
  );
}

export type ComingSoon = { title: string; body: string } | null;

type DialerContextValue = {
  agent: AgentIdentity;
  /** True only when a real lead record is loaded into the cockpit. */
  hasLead: boolean;
  /** True only in an opted-in development build. Never true in production. */
  demoDataEnabled: boolean;
  /** True only on the isolated /cockpit-preview route. */
  previewMode: boolean;
  leads: Lead[];
  lead: Lead;
  leadIndex: number;
  leadState: LeadState;
  callStatus: CallStatus;
  seconds: number;
  muted: boolean;
  onHold: boolean;
  recording: boolean;
  isLive: boolean;
  demoMode: "neutral" | "live";
  transcript: TranscriptLine[];
  autoScroll: boolean;
  dialingMode: DialingMode;
  lines: number;
  callsToday: number;
  appointmentsToday: number;
  nextCallIn: number;
  dispositionPromptOpen: boolean;
  comingSoon: ComingSoon;
  aiSummary: typeof AI_SUMMARY;
  slots: string[];
  territoryRep: typeof TERRITORY_REP;
  // actions
  startDialing: () => void;
  endCall: () => void;
  holdCall: () => void;
  muteCall: () => void;
  transferCall: (label: string) => void;
  addCall: (label: string) => void;
  selectDisposition: (d: Disposition) => void;
  getNextLead: () => void;
  getPreviousLead: () => void;
  scheduleAppointment: (a: Appointment) => void;
  loadProperty: (leadId?: string) => Lead["property"];
  loadTranscript: () => TranscriptLine[];
  loadAISummary: () => typeof AI_SUMMARY;
  sendSMS: (body: string) => void;
  sendEmail: (subject: string) => void;
  addNote: (body: string) => void;
  updateNote: (id: string, body: string) => void;
  deleteNote: (id: string) => void;
  insertResponse: (text: string) => void;
  setAutoScroll: (v: boolean) => void;
  setDialingMode: (m: DialingMode) => void;
  setLines: (n: number) => void;
  setDemoMode: (m: "neutral" | "live") => void;
  setDispositionPromptOpen: (v: boolean) => void;
  openComingSoon: (title: string, body?: string) => void;
  closeComingSoon: () => void;
  addTimelineEvent: (kind: TimelineKind, title: string, detail: string) => void;
  // property / maps
  selectedProperty: SelectedProperty | null;
  propertyIntel: PropertyIntelExtended;
  selectProperty: (p: SelectedProperty) => void;
  clearSelectedProperty: () => void;
  /** active-call lead address > selected lead address > default demo address */
  effectiveAddress: string;
  propertyLocationState:
    "no_lead" | "lead_loaded" | "no_address" | "geocoding" | "resolved" | "geocode_failed";
  resolveEffectiveAddress: () => void;
};

const DialerContext = createContext<DialerContextValue | null>(null);

/**
 * Cockpit state provider.
 *
 * @param preview  When true the provider runs in isolated PREVIEW MODE: demo
 *                 fixtures are loaded and every telephony control is simulated
 *                 locally. Preview state is persisted under its own storage key
 *                 and can never leak into the production `/cockpit` provider.
 */
export function DialerProvider({
  children,
  preview = false,
}: {
  children: ReactNode;
  preview?: boolean;
}) {
  const demoEnabled = DEMO_DATA_ENABLED || preview;
  const { bootstrap } = useVicidialSession();
  const activeLeads = useMemo(() => {
    if (demoEnabled) return activeLeadsFor(true);
    return bootstrap.runtime.lead ? [vicidialLeadToCockpitLead(bootstrap.runtime.lead)] : [];
  }, [demoEnabled, bootstrap.runtime.lead]);
  const storageKey = preview ? PREVIEW_STORAGE_KEY : STORAGE_KEY;

  const [leadIndex, setLeadIndex] = useState(0);
  const [states, setStates] = useState<PersistShape>(() => initialLeadStates(demoEnabled));
  const [hydrated, setHydrated] = useState(false);
  const [properties, setProperties] = useState<Record<string, SelectedProperty>>({});
  const [geocoded, setGeocoded] = useState<Record<string, SelectedProperty>>({});
  const [geocodeFailures, setGeocodeFailures] = useState<Record<string, true>>({});
  const [geocodingAddress, setGeocodingAddress] = useState<string | null>(null);
  const resolvingRef = useRef<Set<string>>(new Set());

  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [onHold, setOnHold] = useState(false);
  const [recording, setRecording] = useState(false);
  const [demoMode, setDemoMode] = useState<"neutral" | "live">("neutral");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [autoScroll, setAutoScroll] = useState(true);
  const [dialingMode, setDialingMode] = useState<DialingMode>("Power Dialer");
  const [lines, setLines] = useState(3);
  const [callsToday, setCallsToday] = useState(demoEnabled ? 37 : 0);
  const [nextCallIn, setNextCallIn] = useState(12);
  const [dispositionPromptOpen, setDispositionPromptOpen] = useState(false);
  const [comingSoon, setComingSoon] = useState<ComingSoon>(null);
  const previousRuntimeState = useRef(bootstrap.runtime.callState);

  const baseLead = activeLeads[leadIndex] ?? EMPTY_LEAD;
  const hasLead = activeLeads.length > 0;
  /* Precedence: the lead's own address when valid, otherwise the demo property. */
  const effectiveAddress = useMemo(() => {
    const a = (baseLead.addressQuery ?? baseLead.address ?? "").trim();
    if (a.length >= 8) return a;
    return demoEnabled ? DEFAULT_DEMO_ADDRESS : "";
  }, [baseLead.addressQuery, baseLead.address]);
  const selectedProperty = properties[baseLead.id] ?? geocoded[effectiveAddress] ?? null;
  const propertyLocationState: DialerContextValue["propertyLocationState"] = !hasLead
    ? "no_lead"
    : !effectiveAddress
      ? "no_address"
      : selectedProperty
        ? "resolved"
        : geocodingAddress === effectiveAddress
          ? "geocoding"
          : geocodeFailures[effectiveAddress]
            ? "geocode_failed"
            : "lead_loaded";
  const propertyIntel = useMemo(
    () => (demoEnabled ? deriveIntel(baseLead.property, selectedProperty) : UNAVAILABLE_INTEL),
    [baseLead.property, selectedProperty],
  );
  const lead: Lead = useMemo(
    () =>
      selectedProperty
        ? {
            ...baseLead,
            address: selectedProperty.formattedAddress || baseLead.address,
            addressQuery: selectedProperty.formattedAddress || baseLead.addressQuery,
            city: selectedProperty.city || baseLead.city,
            state: selectedProperty.state || baseLead.state,
            property: {
              lotSize: propertyIntel.lotSize,
              livingArea: propertyIntel.livingArea,
              yearBuilt: propertyIntel.yearBuilt,
              roofType: propertyIntel.roofType,
              hoa: propertyIntel.hoa,
              estimatedValue: propertyIntel.estimatedValue,
            },
          }
        : baseLead,
    [baseLead, selectedProperty, propertyIntel],
  );
  const leadState = states[lead.id] ?? baseLeadState(lead, demoEnabled);
  const isLive = callStatus === "connected" || callStatus === "dialing";

  /* Production call lifecycle is driven only by VICIdial, never timers/mocks. */
  useEffect(() => {
    if (demoEnabled) return;
    const current = bootstrap.runtime.callState;
    const previous = previousRuntimeState.current;
    previousRuntimeState.current = current;
    if (current === "incall") {
      if (previous !== "incall") setSeconds(0);
      setCallStatus("connected");
    } else if (current === "ringing") {
      setCallStatus("dialing");
    } else if (previous === "incall") {
      setCallStatus("ended");
    } else {
      setCallStatus("idle");
    }
  }, [bootstrap.runtime.callState, demoEnabled]);

  /* ---------- persistence ---------- */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistShape;
        setStates((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      /* ignore malformed storage */
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(states));
    } catch {
      /* storage unavailable */
    }
  }, [states, hydrated, storageKey]);

  const patchLead = useCallback(
    (id: string, patch: (s: LeadState) => LeadState) => {
      setStates((prev) => {
        const current =
          prev[id] ??
          baseLeadState(activeLeads.find((l: Lead) => l.id === id) ?? EMPTY_LEAD, demoEnabled);
        return { ...prev, [id]: patch(current) };
      });
    },
    [activeLeads, demoEnabled],
  );

  const addTimelineEvent = useCallback(
    (kind: TimelineKind, title: string, detail: string) => {
      const event: TimelineEvent = {
        id: uid("ev"),
        kind,
        title,
        detail,
        at: `Today · ${clockLabel()}`,
      };
      patchLead(lead.id, (s) => ({ ...s, timeline: [event, ...s.timeline] }));
    },
    [lead.id, patchLead],
  );

  /* ---------- call timer ---------- */
  useEffect(() => {
    if (callStatus !== "connected" || onHold) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [callStatus, onHold]);

  /* ---------- dialing → connected ---------- */
  useEffect(() => {
    if (!demoEnabled) return;
    if (callStatus !== "dialing") return;
    const t = window.setTimeout(() => {
      setCallStatus("connected");
      setRecording(true);
      setDemoMode("live");
      addTimelineEvent("call", "Call Connected", `Outbound · ${lead.phone} · Recording`);
      toast.success("Call connected", { description: `${lead.name} · ${lead.phone}` });
    }, 1800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callStatus, demoEnabled]);

  /* ---------- transcript simulation ---------- */
  const lineRef = useRef(0);
  useEffect(() => {
    // Simulated transcript exists only in an opted-in development build.
    if (!demoEnabled) return;
    if (callStatus !== "connected" || onHold) return;
    const t = window.setInterval(() => {
      const next = DEMO_TRANSCRIPT[lineRef.current];
      if (!next) {
        window.clearInterval(t);
        return;
      }
      lineRef.current += 1;
      setTranscript((prev) => [
        ...prev,
        { id: uid("tr"), speaker: next.speaker, text: next.text, at: clockLabel() },
      ]);
    }, 2400);
    return () => window.clearInterval(t);
  }, [callStatus, onHold, demoEnabled]);

  /* ---------- next call countdown ---------- */
  useEffect(() => {
    if (callStatus === "connected" || callStatus === "dialing") return;
    const t = window.setInterval(() => setNextCallIn((n) => (n <= 1 ? 15 : n - 1)), 1000);
    return () => window.clearInterval(t);
  }, [callStatus]);

  /* ---------- mock service layer ---------- */
  const startDialing = useCallback(() => {
    if (callStatus === "dialing" || callStatus === "connected") return;
    if (!demoEnabled) {
      // Never simulate a call in the authenticated production cockpit.
      toast("Dialing unavailable", {
        description:
          "A VICIdial live-agent session and campaign lead delivery must be active before dialing.",
      });
      return;
    }
    lineRef.current = 0;
    setTranscript([]);
    setSeconds(0);
    setMuted(false);
    setOnHold(false);
    setCallStatus("dialing");
    setCallsToday((c) => c + 1);
    toast("Dialing…", { description: `${lead.name} · ${lead.phone}` });
  }, [callStatus, lead.name, lead.phone]);

  const endCall = useCallback(() => {
    if (callStatus === "idle" || callStatus === "ended") return;
    setCallStatus("ended");
    setRecording(false);
    setOnHold(false);
    setDispositionPromptOpen(true);
    const mm = Math.floor(seconds / 60);
    const ss = seconds % 60;
    addTimelineEvent("call", "Call Ended", `Duration ${mm}m ${ss}s · Recording saved`);
    toast("Call ended", { description: "Select a disposition to release the line." });
  }, [callStatus, seconds, addTimelineEvent]);

  const holdCall = useCallback(() => {
    if (callStatus !== "connected") {
      toast("No active call to hold");
      return;
    }
    setOnHold((h) => {
      toast(h ? "Call resumed" : "Call on hold");
      return !h;
    });
  }, [callStatus]);

  const muteCall = useCallback(() => {
    setMuted((m) => {
      toast(m ? "Microphone unmuted" : "Microphone muted");
      return !m;
    });
  }, []);

  const transferCall = useCallback(
    (label: string) => {
      addTimelineEvent("call", "Call Transferred", `Warm transfer to ${label}`);
      toast.success("Transfer initiated", { description: `Connecting ${label}…` });
    },
    [addTimelineEvent],
  );

  const addCall = useCallback(
    (label: string) => {
      addTimelineEvent("call", "Participant Added", `${label} joined the call`);
      toast.success("Participant added", { description: label });
    },
    [addTimelineEvent],
  );

  const sendSMS = useCallback(
    (body: string) => {
      addTimelineEvent("sms", "SMS Sent", body);
      toast.success("SMS sent", { description: lead.phone });
    },
    [addTimelineEvent, lead.phone],
  );

  const sendEmail = useCallback(
    (subject: string) => {
      addTimelineEvent("email", "Email Sent", subject);
      toast.success("Email sent", { description: lead.email });
    },
    [addTimelineEvent, lead.email],
  );

  const selectDisposition = useCallback(
    (d: Disposition) => {
      const stage = DISPOSITION_STAGE[d];
      patchLead(lead.id, (s) => ({
        ...s,
        disposition: d,
        stage: stage ?? s.stage,
        timeline: [
          {
            id: uid("ev"),
            kind: "disposition",
            title: "Call Disposition",
            detail: `${d} — logged by ${AGENT.name}`,
            at: `Today · ${clockLabel()}`,
          },
          ...s.timeline,
        ],
      }));
      setDispositionPromptOpen(false);
      toast.success(`Disposition saved: ${d}`, {
        description: stage ? `Journey stage updated to ${stage}.` : "Lead record updated.",
      });
    },
    [lead.id, patchLead],
  );

  const scheduleAppointment = useCallback(
    (a: Appointment) => {
      patchLead(lead.id, (s) => ({
        ...s,
        appointment: a,
        stage: "Appointment",
        timeline: [
          {
            id: uid("ev"),
            kind: "appointment",
            title: "Appointment Scheduled",
            detail: `${a.dateLabel} at ${a.time} with ${a.rep}`,
            at: `Today · ${clockLabel()}`,
          },
          {
            id: uid("ev"),
            kind: "sms",
            title: "SMS Sent",
            detail: `Confirmation for ${a.dateLabel} at ${a.time}`,
            at: `Today · ${clockLabel()}`,
          },
          {
            id: uid("ev"),
            kind: "email",
            title: "Email Sent",
            detail: "Appointment confirmation and savings breakdown",
            at: `Today · ${clockLabel()}`,
          },
          ...s.timeline,
        ],
      }));
      toast.success("Appointment confirmed", {
        description: `${a.dateLabel} at ${a.time} · ${a.rep} · SMS + email sent`,
      });
    },
    [lead.id, patchLead],
  );

  const moveLead = useCallback(
    (dir: 1 | -1) => {
      if (callStatus === "connected" || callStatus === "dialing") {
        toast("End the active call before switching leads");
        return;
      }
      if (activeLeads.length === 0) {
        toast("No lead loaded — lead delivery is not connected yet");
        return;
      }
      setLeadIndex((i) => (i + dir + activeLeads.length) % activeLeads.length);
      setTranscript([]);
      lineRef.current = 0;
      setSeconds(0);
      setCallStatus("idle");
      setDemoMode("neutral");
    },
    [callStatus, activeLeads],
  );

  const getNextLead = useCallback(() => moveLead(1), [moveLead]);
  const getPreviousLead = useCallback(() => moveLead(-1), [moveLead]);

  const loadProperty = useCallback(
    (leadId?: string) => (activeLeads.find((l) => l.id === leadId) ?? lead).property,
    [lead, activeLeads],
  );
  const loadTranscript = useCallback(() => transcript, [transcript]);
  const loadAISummary = useCallback(() => AI_SUMMARY, []);

  const insertResponse = useCallback((text: string) => {
    setTranscript((prev) => [
      ...prev,
      { id: uid("tr"), speaker: "Agent", text, at: clockLabel(), highlighted: true },
    ]);
    toast.success("Response inserted into transcript");
  }, []);

  const addNote = useCallback(
    (body: string) => {
      patchLead(lead.id, (s) => ({
        ...s,
        notes: [
          { id: uid("note"), body, author: AGENT.name, at: `Today · ${clockLabel()}` },
          ...s.notes,
        ],
      }));
      toast.success("Note saved");
    },
    [lead.id, patchLead],
  );

  const updateNote = useCallback(
    (id: string, body: string) => {
      patchLead(lead.id, (s) => ({
        ...s,
        notes: s.notes.map((n) => (n.id === id ? { ...n, body } : n)),
      }));
      toast.success("Note updated");
    },
    [lead.id, patchLead],
  );

  const deleteNote = useCallback(
    (id: string) => {
      patchLead(lead.id, (s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));
      toast("Note deleted");
    },
    [lead.id, patchLead],
  );

  const openComingSoon = useCallback((title: string, body?: string) => {
    setComingSoon({
      title,
      body:
        body ??
        "This module is part of the Artemis roadmap. The prototype focuses on the Power Dialer cockpit — this surface will connect once the backend integration lands.",
    });
  }, []);

  const selectProperty = useCallback(
    (p: SelectedProperty) => {
      setProperties((prev) => ({ ...prev, [baseLead.id]: p }));
      addTimelineEvent(
        "note",
        "Property Updated",
        `${p.formattedAddress} · ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`,
      );
      toast.success("Property location updated", { description: p.formattedAddress });
    },
    [baseLead.id, addTimelineEvent],
  );

  /** Geocode the effective address once and cache it by address string. */
  const resolveEffectiveAddress = useCallback(() => {
    if (!effectiveAddress || effectiveAddress.length < 8) return;
    if (properties[baseLead.id] || geocoded[effectiveAddress]) return;
    if (resolvingRef.current.has(effectiveAddress)) return;
    resolvingRef.current.add(effectiveAddress);
    const target = effectiveAddress;
    setGeocodingAddress(target);
    setGeocodeFailures((prev) => {
      const next = { ...prev };
      delete next[target];
      return next;
    });
    void geocodeAddress(target)
      .then((geo) => {
        if (geo) setGeocoded((prev) => (prev[target] ? prev : { ...prev, [target]: geo }));
        else setGeocodeFailures((prev) => ({ ...prev, [target]: true }));
      })
      .catch(() => {
        setGeocodeFailures((prev) => ({ ...prev, [target]: true }));
      })
      .finally(() => {
        resolvingRef.current.delete(target);
        setGeocodingAddress((current) => (current === target ? null : current));
      });
  }, [baseLead.id, effectiveAddress, geocoded, properties]);

  const clearSelectedProperty = useCallback(() => {
    setProperties((prev) => {
      const next = { ...prev };
      delete next[baseLead.id];
      return next;
    });
  }, [baseLead.id]);

  const appointmentsToday = useMemo(
    () => Object.values(states).filter((s) => s.appointment).length + (demoEnabled ? 2 : 0),
    [states],
  );

  /* ---------- real authenticated agent identity (VICIdial session) ---------- */
  const agent: AgentIdentity = useMemo(() => {
    const session = bootstrap.session;
    if (!session) {
      return demoEnabled
        ? { ...AGENT }
        : {
            name: "Not signed in",
            role: "No VICIdial session",
            status: "Offline",
            extension: "—",
            campaign: "—",
          };
    }
    const user = session.user;
    const group = session.userGroup?.groupName ?? user.userGroupId ?? "no group";
    return {
      name: user.fullName?.trim() || user.user,
      role: `${user.user} · L${user.userLevel ?? "–"} · ${group}`,
      status: bootstrap.operational.dialingAvailable
        ? "Dialing ready"
        : bootstrap.operational.authenticated
          ? "Authenticated"
          : "Offline",
      extension: session.phone?.extension ?? "—",
      campaign: session.campaign
        ? session.campaign.campaignName?.trim() || session.campaign.campaignId
        : "No campaign selected",
    };
  }, [bootstrap]);

  const value: DialerContextValue = {
    agent,
    hasLead,
    demoDataEnabled: demoEnabled,
    previewMode: preview,
    leads: activeLeads,
    lead,
    leadIndex,
    leadState,
    callStatus,
    seconds,
    muted,
    onHold,
    recording,
    isLive,
    demoMode,
    transcript,
    autoScroll,
    dialingMode,
    lines,
    callsToday,
    appointmentsToday,
    nextCallIn,
    dispositionPromptOpen,
    comingSoon,
    aiSummary: AI_SUMMARY,
    slots: APPOINTMENT_SLOTS,
    territoryRep: TERRITORY_REP,
    startDialing,
    endCall,
    holdCall,
    muteCall,
    transferCall,
    addCall,
    selectDisposition,
    getNextLead,
    getPreviousLead,
    scheduleAppointment,
    loadProperty,
    loadTranscript,
    loadAISummary,
    sendSMS,
    sendEmail,
    addNote,
    updateNote,
    deleteNote,
    insertResponse,
    setAutoScroll,
    setDialingMode,
    setLines,
    setDemoMode,
    setDispositionPromptOpen,
    openComingSoon,
    closeComingSoon: () => setComingSoon(null),
    addTimelineEvent,
    selectedProperty,
    propertyIntel,
    selectProperty,
    clearSelectedProperty,
    effectiveAddress,
    propertyLocationState,
    resolveEffectiveAddress,
  };

  return <DialerContext.Provider value={value}>{children}</DialerContext.Provider>;
}

export function useDialer() {
  const ctx = useContext(DialerContext);
  if (!ctx) throw new Error("useDialer must be used inside <DialerProvider>");
  return ctx;
}

export function formatDuration(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
