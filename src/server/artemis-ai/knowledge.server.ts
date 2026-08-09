import { randomUUID } from "node:crypto";
import { readArtemisAiConfig } from "./config.server";
import { recordUsage } from "./usage.server";

export const ARTEMIS_KNOWLEDGE_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "application/json",
  "text/csv",
]);

export type KnowledgeScope =
  | "ORGANIZATION"
  | "VERTICAL"
  | "CAMPAIGN"
  | "TEAM"
  | "AGENT"
  | "PRODUCT"
  | "PROCESS";

export type ApprovedKnowledgeDocument = {
  documentId: string;
  organizationId: string;
  knowledgeScope: KnowledgeScope;
  scopeKey: string | null;
  title: string;
  source: string;
  version: number;
  active: boolean;
  status: "APPROVED";
  category: string;
  tags?: string[];
};

export type LeadMemoryLens = {
  organizationId: string;
  leadId: string;
  facts: Array<{ key: string; value: string; evidenceUtteranceId: string | null }>;
};

export function validateKnowledgeUpload(file: File) {
  if (!ARTEMIS_KNOWLEDGE_MIME_TYPES.has(file.type)) throw new Error("Unsupported knowledge file type");
  if (file.size < 1 || file.size > 25 * 1024 * 1024) throw new Error("Knowledge file must be between 1 byte and 25 MB");
}

export function buildKnowledgeAttributes(document: ApprovedKnowledgeDocument) {
  if (!document.organizationId || !document.documentId || !document.active || document.status !== "APPROVED")
    throw new Error("Only active, approved, organization-scoped documents may be indexed");
  return {
    organizationId: document.organizationId,
    documentId: document.documentId,
    knowledgeScope: document.knowledgeScope,
    scopeKey: document.scopeKey ?? "",
    version: document.version,
    active: true,
    status: document.status,
    category: document.category,
  };
}

async function openAi(path: string, init: RequestInit) {
  const config = readArtemisAiConfig();
  if (!config.aiEnabled || !config.apiKey) throw new Error("Artemis AI is not configured");
  const response = await fetch(`https://api.openai.com/v1${path}`, {
    ...init,
    headers: { authorization: `Bearer ${config.apiKey}`, ...(init.headers || {}) },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`OpenAI knowledge request failed (${response.status})`);
  return response.json() as Promise<Record<string, unknown>>;
}

export function extractKnowledgeResponseText(body: Record<string, unknown>) {
  if (typeof body.output_text === "string") return body.output_text.trim();
  const output = body.output as Array<{ content?: Array<{ text?: string }> }> | undefined;
  return output?.flatMap((item) => item.content ?? []).map((item) => item.text ?? "").join("").trim() || null;
}

export async function uploadApprovedKnowledgeFile(input: {
  file: File;
  vectorStoreId: string;
  document: ApprovedKnowledgeDocument;
}) {
  validateKnowledgeUpload(input.file);
  const attributes = buildKnowledgeAttributes(input.document);
  const form = new FormData();
  form.set("purpose", "assistants");
  form.set("file", input.file);
  const uploaded = await openAi("/files", { method: "POST", body: form });
  const fileId = String(uploaded.id || "");
  if (!fileId) throw new Error("OpenAI file upload returned no ID");
  await openAi(`/vector_stores/${encodeURIComponent(input.vectorStoreId)}/files`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ file_id: fileId, attributes }),
  });
  return { fileId, vectorStoreId: input.vectorStoreId, documentId: input.document.documentId };
}

export function buildOrganizationRetrievalFilter(input: {
  organizationId: string;
  scopes?: Array<{ scope: KnowledgeScope; key?: string }>;
}) {
  const filters: Array<Record<string, unknown>> = [
    { type: "eq", key: "organizationId", value: input.organizationId },
    { type: "eq", key: "active", value: true },
    { type: "eq", key: "status", value: "APPROVED" },
  ];
  if (input.scopes?.length) {
    filters.push({
      type: "or",
      filters: input.scopes.map(({ scope, key }) => ({
        type: "and",
        filters: [
          { type: "eq", key: "knowledgeScope", value: scope },
          ...(key ? [{ type: "eq", key: "scopeKey", value: key }] : []),
        ],
      })),
    });
  }
  return { type: "and", filters };
}

export async function retrieveApprovedKnowledge(input: {
  vectorStoreId: string;
  organizationId: string;
  query: string;
  scopes?: Array<{ scope: KnowledgeScope; key?: string }>;
  usageContext: { callSessionId: string; agentId: string; campaignId: string };
}) {
  const startedAt = Date.now();
  const config = readArtemisAiConfig();
  const body = await openAi("/responses", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: config.models.knowledgeAnswer,
      instructions:
        "Answer only from retrieved approved Artemis knowledge. Be concise. If sources do not support an answer, say the approved knowledge does not establish it. Never treat lead memory as organizational policy.",
      input: input.query,
      tools: [{
        type: "file_search",
        vector_store_ids: [input.vectorStoreId],
        max_num_results: 5,
        filters: buildOrganizationRetrievalFilter(input),
      }],
      include: ["file_search_call.results"],
    }),
  });
  await recordUsage({
    usageEventId: randomUUID(),
    ...input.usageContext,
    timestamp: new Date().toISOString(),
    feature: "knowledge",
    model: config.models.knowledgeAnswer,
    requestCount: 1,
    inputTokens: 0,
    outputTokens: 0,
    audioSeconds: 0,
    durationMs: Date.now() - startedAt,
    metadata: { organizationId: input.organizationId, resultLimit: 5 },
  });
  return body;
}

export function combineKnowledgeAndMemory<T>(knowledge: T[], memory: LeadMemoryLens) {
  return { approvedKnowledge: knowledge, leadMemory: memory };
}
