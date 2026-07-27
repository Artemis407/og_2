// Deterministic completeness/readiness scoring for design requests.
// Pure function, easy to swap for a server-side implementation later.

export interface DesignRequestDraft {
  customerName: string;
  customerEmail: string;
  address: string;
  projectType: string;
  complexity: "Simple" | "Standard" | "Complex" | "";
  budgetRange: string;
  desiredDate: string;
  description: string;
  fileNames: string[];
}

export interface ReadinessBreakdown {
  score: number;
  factors: { label: string; earned: number; max: number; ok: boolean }[];
  missing: string[];
}

export function scoreReadiness(d: DesignRequestDraft): ReadinessBreakdown {
  const factors: ReadinessBreakdown["factors"] = [];
  const push = (label: string, earned: number, max: number) =>
    factors.push({ label, earned, max, ok: earned >= max });

  push("Contact", d.customerName.trim() && d.customerEmail.includes("@") ? 10 : 0, 10);
  push("Site address", d.address.trim().length >= 6 ? 15 : 0, 15);
  push("Project type", d.projectType ? 10 : 0, 10);
  push("Complexity", d.complexity ? 5 : 0, 5);
  push("Budget range", d.budgetRange ? 10 : 0, 10);
  push("Target date", d.desiredDate ? 10 : 0, 10);
  const desc = d.description.trim().length;
  push("Description", Math.min(20, Math.round((desc / 240) * 20)), 20);
  push("Reference files", Math.min(20, d.fileNames.length * 5), 20);

  const score = factors.reduce((a, f) => a + f.earned, 0);
  const missing = factors.filter((f) => !f.ok).map((f) => f.label);
  return { score, factors, missing };
}
