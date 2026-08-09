import { describe, expect, it } from "vitest";
import {
  buildKnowledgeAttributes,
  buildOrganizationRetrievalFilter,
  combineKnowledgeAndMemory,
  extractKnowledgeResponseText,
} from "./knowledge.server";

describe("Artemis knowledge isolation", () => {
  it("always filters retrieval to one organization and active documents", () => {
    const filter = buildOrganizationRetrievalFilter({
      organizationId: "org-a",
      scopes: [{ scope: "CAMPAIGN", key: "3333" }, { scope: "ORGANIZATION" }],
    });
    expect(JSON.stringify(filter)).toContain('"organizationId","value":"org-a"');
    expect(JSON.stringify(filter)).toContain('"active","value":true');
    expect(JSON.stringify(filter)).toContain('"status","value":"APPROVED"');
    expect(JSON.stringify(filter)).not.toContain("org-b");
  });

  it("refuses to index inactive knowledge", () => {
    expect(() =>
      buildKnowledgeAttributes({
        documentId: "doc-1",
        organizationId: "org-a",
        knowledgeScope: "PROCESS",
        scopeKey: null,
        title: "Permitting",
        source: "policy",
        version: 2,
        active: false,
        status: "APPROVED",
        category: "PROCESS KNOWLEDGE",
      }),
    ).toThrow(/active/);
  });

  it("keeps approved knowledge and lead memory as separate lenses", () => {
    const result = combineKnowledgeAndMemory(["Typical timeline: 4-8 weeks"], {
      organizationId: "org-a",
      leadId: "lead-1",
      facts: [{ key: "deadline", value: "Before Thanksgiving", evidenceUtteranceId: "u-1" }],
    });
    expect(result.approvedKnowledge).toEqual(["Typical timeline: 4-8 weeks"]);
    expect(result.leadMemory.leadId).toBe("lead-1");
  });
  it("extracts approved retrieval response text", () => {
    expect(extractKnowledgeResponseText({ output_text: "Approved script" })).toBe("Approved script");
  });
});
