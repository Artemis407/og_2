// Mock data for the Artemis Design Portal V1 shell.
// Replace with server-function calls once the service layer is wired.

export type ProjectStatus =
  | "waiting_for_designer"
  | "in_progress"
  | "design_complete"
  | "proposal_sent"
  | "closed";

export interface Project {
  id: string;
  number: string;
  title: string;
  address: string;
  customerName: string;
  customerEmail: string;
  projectType: string;
  complexity: "Simple" | "Standard" | "Complex";
  readinessScore: number;
  filesCount: number;
  dueDate: string;
  status: ProjectStatus;
  priority: "Low" | "Normal" | "High";
  claimedBy?: string;
  createdAt: string;
}

export interface Designer {
  id: string;
  name: string;
  role: string;
  activeSlots: number;
  totalSlots: number;
  specialties: string[];
  status: "available" | "busy" | "at_capacity";
}

export interface ActivityEvent {
  id: string;
  type: "created" | "claimed" | "completed" | "proposal_sent" | "info_requested";
  message: string;
  timestamp: string;
}

export const KPI = {
  waiting: 8,
  inProgress: 14,
  completed: 21,
  turnaroundHours: 98.4,
  waitingDelta: "+2 since yesterday",
  progressNote: "4 active sprints",
  completedNote: "Avg. 4.2d / project",
  turnaroundNote: "Optimized",
};

export const PROJECTS: Project[] = [
  {
    id: "prj_01",
    number: "PRJ-8821",
    title: "1242 Canyon Road — Modern Infinity Edge",
    address: "1242 Canyon Road, Malibu CA",
    customerName: "Sarah Montgomery",
    customerEmail: "sarah@montgomery.co",
    projectType: "Natural Stone Accents",
    complexity: "Complex",
    readinessScore: 92,
    filesCount: 12,
    dueDate: "Oct 24",
    status: "waiting_for_designer",
    priority: "High",
    createdAt: "2 hours ago",
  },
  {
    id: "prj_02",
    number: "PRJ-8822",
    title: "488 East Shoreline — Glass Tile Plunge",
    address: "488 East Shoreline, Austin TX",
    customerName: "Robert Chen",
    customerEmail: "robert.chen@mail.com",
    projectType: "Integrated Spa",
    complexity: "Standard",
    readinessScore: 74,
    filesCount: 8,
    dueDate: "Oct 28",
    status: "in_progress",
    priority: "Normal",
    claimedBy: "Marcus Thorne",
    createdAt: "Yesterday",
  },
  {
    id: "prj_03",
    number: "PRJ-8824",
    title: "The Ridge Estate — Olympic Length Lap Pool",
    address: "The Ridge Estate, Henderson NV",
    customerName: "Henderson Corp",
    customerEmail: "ops@henderson.corp",
    projectType: "Commercial Specs",
    complexity: "Complex",
    readinessScore: 87,
    filesCount: 32,
    dueDate: "Oct 22",
    status: "waiting_for_designer",
    priority: "High",
    createdAt: "5 hours ago",
  },
  {
    id: "prj_04",
    number: "PRJ-8825",
    title: "9 Palm Court — Courtyard Reflecting Pool",
    address: "9 Palm Court, Palm Springs CA",
    customerName: "Ines Duarte",
    customerEmail: "ines@duarte.studio",
    projectType: "Minimal Reflecting Pool",
    complexity: "Standard",
    readinessScore: 81,
    filesCount: 14,
    dueDate: "Nov 04",
    status: "design_complete",
    priority: "Normal",
    claimedBy: "Elena Rossi",
    createdAt: "3 days ago",
  },
];

export const DESIGNERS: Designer[] = [
  {
    id: "dsg_01",
    name: "Marcus Thorne",
    role: "Senior Designer",
    activeSlots: 3,
    totalSlots: 4,
    specialties: ["Luxury", "Infinity"],
    status: "busy",
  },
  {
    id: "dsg_02",
    name: "Elena Rossi",
    role: "Design Lead",
    activeSlots: 4,
    totalSlots: 4,
    specialties: ["Landscape", "Renovation"],
    status: "at_capacity",
  },
  {
    id: "dsg_03",
    name: "David Ahn",
    role: "Designer",
    activeSlots: 2,
    totalSlots: 4,
    specialties: ["Commercial", "Lap Pools"],
    status: "available",
  },
];

export const ACTIVITY: ActivityEvent[] = [
  {
    id: "evt_01",
    type: "proposal_sent",
    message: "Proposal sent for Thompson Suite",
    timestamp: "14m ago",
  },
  {
    id: "evt_02",
    type: "claimed",
    message: "Elena Rossi claimed Miller Estate",
    timestamp: "1h ago",
  },
  {
    id: "evt_03",
    type: "created",
    message: "New design request: Canyon Ridge",
    timestamp: "3h ago",
  },
  {
    id: "evt_04",
    type: "completed",
    message: "Design complete: 9 Palm Court",
    timestamp: "Yesterday",
  },
];

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  waiting_for_designer: "Waiting for Designer",
  in_progress: "In Progress",
  design_complete: "Design Complete",
  proposal_sent: "Proposal Sent",
  closed: "Closed",
};
