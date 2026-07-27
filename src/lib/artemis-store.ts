// In-memory + localStorage store for the Artemis V1 mock service layer.
// Uses useSyncExternalStore so components re-render on any mutation.
// Every state-changing action appends to a per-project event timeline —
// this is the same shape we want the server-side event log to have later.

import { useSyncExternalStore } from "react";
import {
  PROJECTS as SEED_PROJECTS,
  DESIGNERS as SEED_DESIGNERS,
  ACTIVITY as SEED_ACTIVITY,
  type Project,
  type Designer,
  type ProjectStatus,
} from "./artemis-data";
import { scoreReadiness, type DesignRequestDraft } from "./readiness";

export type Role = "homeowner" | "designer" | "sales" | "admin";

export type EventType =
  | "created"
  | "readiness_scored"
  | "info_requested"
  | "claimed"
  | "unclaimed"
  | "note_added"
  | "completed"
  | "proposal_sent"
  | "proposal_accepted"
  | "closed";

export interface ProjectEvent {
  id: string;
  projectId: string;
  type: EventType;
  actor: string;
  message: string;
  meta?: Record<string, unknown>;
  at: string; // ISO
}

export interface Proposal {
  projectId: string;
  amount: number;
  sentAt: string;
  sentBy: string;
  status: "draft" | "sent" | "accepted" | "declined";
}

interface State {
  role: Role;
  currentDesignerId: string;
  projects: Project[];
  designers: Designer[];
  events: ProjectEvent[];
  proposals: Record<string, Proposal>;
}

const STORAGE_KEY = "artemis.v1.state";

function seedEvents(): ProjectEvent[] {
  const now = Date.now();
  const base: ProjectEvent[] = [];
  SEED_PROJECTS.forEach((p, i) => {
    base.push({
      id: `evt_seed_c_${p.id}`,
      projectId: p.id,
      type: "created",
      actor: p.customerName,
      message: `Design request submitted for ${p.address}.`,
      at: new Date(now - (i + 4) * 3_600_000).toISOString(),
    });
    base.push({
      id: `evt_seed_r_${p.id}`,
      projectId: p.id,
      type: "readiness_scored",
      actor: "System",
      message: `Readiness scored ${p.readinessScore}/100.`,
      at: new Date(now - (i + 4) * 3_600_000 + 60_000).toISOString(),
    });
    if (p.claimedBy) {
      base.push({
        id: `evt_seed_cl_${p.id}`,
        projectId: p.id,
        type: "claimed",
        actor: p.claimedBy,
        message: `${p.claimedBy} claimed the project.`,
        at: new Date(now - (i + 2) * 3_600_000).toISOString(),
      });
    }
    if (p.status === "design_complete") {
      base.push({
        id: `evt_seed_done_${p.id}`,
        projectId: p.id,
        type: "completed",
        actor: p.claimedBy ?? "Designer",
        message: `Design package marked complete.`,
        at: new Date(now - 1 * 3_600_000).toISOString(),
      });
    }
  });
  // fold in top-level activity as unattached notes if useful — skipped for now
  void SEED_ACTIVITY;
  return base;
}

function initialState(): State {
  return {
    role: "designer",
    currentDesignerId: SEED_DESIGNERS[0]!.id,
    projects: structuredClone(SEED_PROJECTS),
    designers: structuredClone(SEED_DESIGNERS),
    events: seedEvents(),
    proposals: {},
  };
}

function load(): State {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as State;
    if (!parsed?.projects) return initialState();
    return parsed;
  } catch {
    return initialState();
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function set(updater: (s: State) => State) {
  state = updater(state);
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot(): State {
  return state;
}

function getServerSnapshot(): State {
  return state;
}

export function useArtemis<T>(selector: (s: State) => T): T {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return selector(snap);
}

// ---------- actions ----------

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function appendEvent(evt: Omit<ProjectEvent, "id" | "at">) {
  set((s) => ({
    ...s,
    events: [
      ...s.events,
      { ...evt, id: uid("evt"), at: new Date().toISOString() },
    ],
  }));
}

export const artemis = {
  setRole(role: Role) {
    set((s) => ({ ...s, role }));
  },
  setCurrentDesigner(id: string) {
    set((s) => ({ ...s, currentDesignerId: id }));
  },
  resetDemo() {
    state = initialState();
    persist();
    listeners.forEach((l) => l());
  },

  createDesignRequest(draft: DesignRequestDraft): Project {
    const readiness = scoreReadiness(draft);
    const id = uid("prj");
    const number = `PRJ-${9000 + Math.floor(Math.random() * 900)}`;
    const project: Project = {
      id,
      number,
      title: `${draft.address.split(",")[0]} — ${draft.projectType || "New Pool Design"}`,
      address: draft.address,
      customerName: draft.customerName,
      customerEmail: draft.customerEmail,
      projectType: draft.projectType || "Unspecified",
      complexity: (draft.complexity || "Standard") as Project["complexity"],
      readinessScore: readiness.score,
      filesCount: draft.fileNames.length,
      dueDate: draft.desiredDate || "TBD",
      status: "waiting_for_designer",
      priority: readiness.score >= 85 ? "High" : "Normal",
      createdAt: "Just now",
    };
    set((s) => ({ ...s, projects: [project, ...s.projects] }));
    appendEvent({
      projectId: id,
      type: "created",
      actor: draft.customerName,
      message: `Design request submitted for ${draft.address}.`,
    });
    appendEvent({
      projectId: id,
      type: "readiness_scored",
      actor: "System",
      message: `Readiness scored ${readiness.score}/100${
        readiness.missing.length ? ` — missing: ${readiness.missing.join(", ")}` : ""
      }.`,
      meta: { score: readiness.score, missing: readiness.missing },
    });
    return project;
  },

  requestMoreInfo(projectId: string, note: string, actor: string) {
    appendEvent({
      projectId,
      type: "info_requested",
      actor,
      message: `Requested more info: ${note}`,
    });
  },

  claimProject(projectId: string, designerId: string): { ok: boolean; reason?: string } {
    const s = state;
    const designer = s.designers.find((d) => d.id === designerId);
    if (!designer) return { ok: false, reason: "Designer not found." };
    const activeForDesigner = s.projects.find(
      (p) => p.claimedBy === designer.name && p.status === "in_progress",
    );
    if (activeForDesigner) {
      return {
        ok: false,
        reason: `${designer.name} already has an active project (${activeForDesigner.number}). Complete it first.`,
      };
    }
    const project = s.projects.find((p) => p.id === projectId);
    if (!project) return { ok: false, reason: "Project not found." };
    if (project.status !== "waiting_for_designer") {
      return { ok: false, reason: "Project is not claimable." };
    }
    set((cur) => ({
      ...cur,
      projects: cur.projects.map((p) =>
        p.id === projectId
          ? { ...p, status: "in_progress" as ProjectStatus, claimedBy: designer.name }
          : p,
      ),
      designers: cur.designers.map((d) =>
        d.id === designerId
          ? {
              ...d,
              activeSlots: Math.min(d.totalSlots, d.activeSlots + 1),
              status:
                d.activeSlots + 1 >= d.totalSlots
                  ? ("at_capacity" as const)
                  : ("busy" as const),
            }
          : d,
      ),
    }));
    appendEvent({
      projectId,
      type: "claimed",
      actor: designer.name,
      message: `${designer.name} claimed the project.`,
    });
    return { ok: true };
  },

  addNote(projectId: string, note: string, actor: string) {
    appendEvent({ projectId, type: "note_added", actor, message: note });
  },

  completeDesign(projectId: string, actor: string) {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return;
    set((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, status: "design_complete" as ProjectStatus } : p,
      ),
      designers: s.designers.map((d) =>
        d.name === project.claimedBy
          ? {
              ...d,
              activeSlots: Math.max(0, d.activeSlots - 1),
              status:
                d.activeSlots - 1 <= 0
                  ? ("available" as const)
                  : ("busy" as const),
            }
          : d,
      ),
    }));
    appendEvent({
      projectId,
      type: "completed",
      actor,
      message: `Design package marked complete.`,
    });
  },

  sendProposal(projectId: string, amount: number, actor: string) {
    const now = new Date().toISOString();
    set((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, status: "proposal_sent" as ProjectStatus } : p,
      ),
      proposals: {
        ...s.proposals,
        [projectId]: {
          projectId,
          amount,
          sentAt: now,
          sentBy: actor,
          status: "sent",
        },
      },
    }));
    appendEvent({
      projectId,
      type: "proposal_sent",
      actor,
      message: `Proposal sent for $${amount.toLocaleString()}.`,
      meta: { amount },
    });
  },

  acceptProposal(projectId: string, actor: string) {
    set((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, status: "closed" as ProjectStatus } : p,
      ),
      proposals: {
        ...s.proposals,
        [projectId]: s.proposals[projectId]
          ? { ...s.proposals[projectId]!, status: "accepted" }
          : s.proposals[projectId]!,
      },
    }));
    appendEvent({
      projectId,
      type: "proposal_accepted",
      actor,
      message: `Proposal accepted — project closed won.`,
    });
  },
};

// ---------- selectors ----------

export const select = {
  projects: (s: State) => s.projects,
  project: (id: string) => (s: State) => s.projects.find((p) => p.id === id),
  events: (projectId: string) => (s: State) =>
    s.events
      .filter((e) => e.projectId === projectId)
      .sort((a, b) => (a.at < b.at ? 1 : -1)),
  allEvents: (s: State) =>
    [...s.events].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 12),
  designers: (s: State) => s.designers,
  role: (s: State) => s.role,
  currentDesigner: (s: State) =>
    s.designers.find((d) => d.id === s.currentDesignerId) ?? s.designers[0]!,
  proposal: (id: string) => (s: State) => s.proposals[id],
  kpis: (s: State) => {
    const p = s.projects;
    return {
      waiting: p.filter((x) => x.status === "waiting_for_designer").length,
      inProgress: p.filter((x) => x.status === "in_progress").length,
      completed: p.filter(
        (x) => x.status === "design_complete" || x.status === "proposal_sent" || x.status === "closed",
      ).length,
      proposals: p.filter((x) => x.status === "proposal_sent").length,
    };
  },
};
