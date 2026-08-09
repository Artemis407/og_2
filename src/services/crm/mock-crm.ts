/**
 * CRM domain contracts + mock service.
 * Swap `MockCrmService` for a real API client without touching pages.
 */

export type Contact = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  owner: string;
  tags: string[];
  createdAt: string;
};

export type Lead = {
  id: string;
  name: string;
  source: string;
  score: number;
  stage: "New" | "Contacted" | "Qualified" | "Appointment" | "Disqualified";
  owner: string;
  value: number;
  updatedAt: string;
};

export type Opportunity = {
  id: string;
  name: string;
  contact: string;
  pipeline: string;
  stage: string;
  value: number;
  probability: number;
  closeDate: string;
};

export type Task = {
  id: string;
  title: string;
  due: string;
  owner: string;
  status: "Open" | "In Progress" | "Done";
  priority: "Low" | "Medium" | "High";
};

export type CustomObjectDefinition = {
  id: string;
  label: string;
  fields: number;
  records: number;
  system: boolean;
};

const NAMES = [
  "Jennifer Davis", "Michael Brown", "Robert Wilson", "Amanda Martinez", "Karen Whitfield",
  "Daniel Cho", "Priya Raman", "Marcus Webb", "Elena Duarte", "Thomas Grant",
  "Sofia Lindqvist", "Andre Bellamy",
];

const CITIES = ["Windermere", "Orlando", "Tampa", "Naples", "Austin", "Frisco"];
const OWNERS = ["D. Remington", "A. Cole", "M. Vance", "S. Ibarra"];

export class MockCrmService {
  async listContacts(): Promise<Contact[]> {
    return NAMES.map((name, i) => ({
      id: `contact-${i + 1}`,
      name,
      email: `${name.split(" ")[0].toLowerCase()}@example.com`,
      phone: `(407) 55${i % 10}-01${10 + i}`,
      city: CITIES[i % CITIES.length],
      owner: OWNERS[i % OWNERS.length],
      tags: i % 3 === 0 ? ["Pool Remodel"] : ["New Build"],
      createdAt: `Aug ${1 + (i % 9)}, 2026`,
    }));
  }

  async listLeads(): Promise<Lead[]> {
    const stages: Lead["stage"][] = ["New", "Contacted", "Qualified", "Appointment", "Disqualified"];
    return NAMES.map((name, i) => ({
      id: `lead-${i + 1}`,
      name,
      source: ["Website", "Paid Search", "Referral", "Inbound Call"][i % 4],
      score: 48 + ((i * 7) % 50),
      stage: stages[i % stages.length],
      owner: OWNERS[i % OWNERS.length],
      value: 42000 + i * 3100,
      updatedAt: `${1 + (i % 50)}m ago`,
    }));
  }

  async listCustomers(): Promise<Contact[]> {
    const contacts = await this.listContacts();
    return contacts.slice(0, 8);
  }

  async listOpportunities(): Promise<Opportunity[]> {
    return NAMES.slice(0, 9).map((name, i) => ({
      id: `opp-${i + 1}`,
      name: `${name.split(" ")[1]} Residence Pool`,
      contact: name,
      pipeline: i % 2 === 0 ? "New Construction" : "Remodel",
      stage: ["Discovery", "Design", "Proposal", "Contract"][i % 4],
      value: 58000 + i * 7400,
      probability: 25 + ((i * 11) % 65),
      closeDate: `Sep ${3 + i}, 2026`,
    }));
  }

  async listTasks(): Promise<Task[]> {
    return NAMES.slice(0, 7).map((name, i) => ({
      id: `task-${i + 1}`,
      title: `Follow up with ${name}`,
      due: `Aug ${10 + i}, 2026`,
      owner: OWNERS[i % OWNERS.length],
      status: (["Open", "In Progress", "Done"] as const)[i % 3],
      priority: (["Low", "Medium", "High"] as const)[i % 3],
    }));
  }

  async listCustomObjects(): Promise<CustomObjectDefinition[]> {
    return [
      { id: "property", label: "Property", fields: 18, records: 1284, system: true },
      { id: "job", label: "Job", fields: 22, records: 419, system: true },
      { id: "estimate", label: "Estimate", fields: 14, records: 622, system: true },
      { id: "invoice", label: "Invoice", fields: 16, records: 508, system: true },
      { id: "equipment", label: "Equipment", fields: 11, records: 2140, system: true },
      { id: "project", label: "Project", fields: 26, records: 331, system: true },
      { id: "custom", label: "Generic Custom Object", fields: 0, records: 0, system: false },
    ];
  }
}

export const crmService = new MockCrmService();
