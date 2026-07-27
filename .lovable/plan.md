
# Permit Intelligence Module — Phase 1

Extends existing Artemis. Reuses auth, roles, projects, homeowners, project_events, notifications, files, design system, and `/api/v1` architecture. No parallel systems.

## Scope for this build (Phase 1)

Ship the full Phase 1 list from the brief: navigation, schema, permits linked to projects, dashboard with status cards, manual stage updates, fees, jurisdiction templates, custom inspections, daily action queue, and event timeline integration. Phase 2 (emails, AI summaries, webhooks) and Phase 3 (jurisdiction APIs, MCP) are deferred but the service layer is shaped to accept them without refactors.

## Database (single migration)

New enums:
- `permit_stage` — the 26 standard stages + 6 exception stages from the brief
- `permit_status_bucket` — `red | orange | yellow | blue | green | gray` (drives dashboard card grouping; each stage maps to one bucket)
- `permit_type` — pool, screen_enclosure, electrical, plumbing, gas, deck, retaining_wall, demolition, other
- `permit_fee_type` — registration, engineering, application, plan_review, resubmittal, impact, issuance, renewal, inspection, other
- `permit_fee_phase` — pre_submission, during_review, pre_issuance, renewal_reinspection
- `inspection_result` — pending, passed, failed, cancelled, waived
- `permit_update_source` — manual, jurisdiction_api, webhook, email_parse, browser_automation

New tables (all with `service_role` + `authenticated` grants, RLS on, staff-read + owner-read policies mirroring `projects`):
- `jurisdictions` — building department directory (name, portal URL, contact info, address, notes)
- `jurisdiction_templates` — per (jurisdiction_id, permit_type) template: required docs, licenses, insurance, forms, typical review days, fee checkpoints (jsonb), expiration rules, inspection sequence (jsonb), close-out requirements, automation availability, notes
- `permits` — linked to `projects(id)`, `homeowners(id)`, optional `jurisdiction_id`, `template_id`; columns: permit_type, permit_number, stage, status_bucket, action_owner (uuid → profiles), coordinator_id, contractor, engineer, submission_date, issue_date, expiration_date, days_in_stage_since, last_update_source, last_checked_at, confidence, raw_status_text, needs_human_review, notes
- `permit_documents` — kind, storage_path, original_name, uploaded_by (reuses existing storage conventions from `project_files`)
- `permit_fees` — permit_id, fee_type, phase, amount, due_date, paid, paid_date, receipt_path, responsible_party, notes
- `permit_inspections` — permit_id, type, sequence, required, inspection_number, scheduled_date, result, passed_date, failed_date, failure_notes, correction_required, reinspection_of (self-fk), report_path, inspector_notes
- `permit_corrections` — permit_id, requested_at, description, resubmitted_at, resolved_at, notes

Reuse `project_events` for the immutable timeline — every permit mutation writes an event with `type: "Permit.*"` and `payload` containing before/after, permit_id, actor. No new events table.

Reuse `notifications` for action-required pings.

Trigger: `permits.updated_at` via existing `tg_set_updated_at`. Trigger to reset `days_in_stage_since` when `stage` changes.

Stage → bucket mapping lives in a SQL `IMMUTABLE` function `permit_stage_bucket(permit_stage) → permit_status_bucket` so the dashboard grouping stays consistent with backend logic.

## Service layer

New file `src/server/services/permits.server.ts` — same shape as `artemis.server.ts`. Exposes:

- `permitService`: `create`, `get`, `search` (filters: bucket, stage, jurisdiction, coordinator, project, needsAction), `updateStage` (validates transitions, records event, refreshes bucket), `assignJurisdiction`, `applyTemplate` (materializes docs/inspections/fees from template into permit-scoped rows so per-permit edits don't mutate the template), `addDocument`, `addFee`, `markFeePaid`, `addInspection`, `scheduleInspection`, `recordInspectionResult`, `requestCorrections`, `recordResubmittal`, `renew`, `close`, `pause`, `cancel`, `reassign`
- `permitDashboardService`: `bucketCounts()`, `actionQueue()` (ranked list using: overdue tasks, approaching expiration, corrections waiting, fees due, failed inspections, missing engineering/registration, ready-to-submit, ready-to-issue, ready-for-final, days-without-update)
- `jurisdictionService`: CRUD for jurisdictions + templates
- `permitReportsService`: stub with signatures for Phase 2 (`generatePermitDailyBrief`, `generatePermitProjectSummary`)

All mutations call `eventService.record({ projectId, type: "Permit.<Action>", ... })` so the existing timeline captures permits automatically. Notifications fan out via existing `notificationService` (action-owner + coordinator role).

Every mutation accepts a `source: permit_update_source` (default `manual`) and updates `last_update_source`, `last_checked_at`, `confidence`, `raw_status_text`, `needs_human_review` — this is the Phase 3 hook, done now so no migration later.

## REST API (under existing `/api/v1`)

Adds these routes, each a thin wrapper calling the service (mirrors existing pattern in `src/routes/api/v1/projects.*.ts`):

```
GET    /api/v1/permits                 list + filters
POST   /api/v1/permits                 create
GET    /api/v1/permits/$id
PATCH  /api/v1/permits/$id             general update
POST   /api/v1/permits/$id/stage       updateStage
POST   /api/v1/permits/$id/jurisdiction assignJurisdiction
POST   /api/v1/permits/$id/apply-template
POST   /api/v1/permits/$id/documents
POST   /api/v1/permits/$id/fees
POST   /api/v1/permits/fees/$id/pay
POST   /api/v1/permits/$id/inspections
PATCH  /api/v1/permits/inspections/$id
POST   /api/v1/permits/inspections/$id/result
POST   /api/v1/permits/$id/corrections
POST   /api/v1/permits/$id/renew
POST   /api/v1/permits/$id/close
GET    /api/v1/permits/dashboard       bucket counts
GET    /api/v1/permits/action-queue
GET    /api/v1/jurisdictions
POST   /api/v1/jurisdictions
GET    /api/v1/jurisdictions/$id/templates
POST   /api/v1/jurisdictions/$id/templates
```

`openapi.json.ts` extended to document all new routes.

Server-fn RPC counterparts added to `src/lib/artemis.functions.ts` and exposed on `api.permits.*` / `api.jurisdictions.*` in `src/lib/api-client.ts`.

## Frontend (Architectural Lithic system, no new visual language)

New nav group "Permits" in `src/components/artemis/app-shell.tsx` with 7 children.

New routes under `src/routes/`:
- `permits.tsx` — Permit Dashboard: 15 bucket cards colored by `status_bucket`, "Today's Permit Priorities" action-queue panel at top, click card → filters `/permits/all?bucket=…`
- `permits.all.tsx` — filterable list (bucket, stage, jurisdiction, coordinator, needs-action)
- `permits.action.tsx` — action queue full view
- `permits.inspections.tsx` — cross-permit inspection calendar/list
- `permits.jurisdictions.tsx` — jurisdiction directory + template editor
- `permits.templates.tsx` — template library
- `permits.reports.tsx` — Phase 2 placeholder wired to service stubs
- `permits.$id.tsx` — permit workspace: stage stepper, fees table, inspections table, documents, corrections, notes, timeline (filtered `project_events` where `payload->>permit_id = $id`), manual controls sidebar

Also add a "Permits" tab to the existing project workspace (`src/routes/projects.$id.tsx`) listing that project's permits with quick-add.

Data via React Query, following existing `useSuspenseQuery(queryOptions)` pattern.

## Business rules enforced server-side

- Stage transitions validated against an allowed-transitions map; admins can force-override with `?force=true`
- `applyTemplate` copies template rows into permit-scoped tables; editing them never touches the template
- Fees are grouped by `phase` in UI, sourced from `permit_fee_phase` column
- Inspections only show for their own permit
- Every write goes through the service → records event → optionally notifies

## Out of scope this turn (Phase 2/3)

Email notifications beyond the existing in-app `notifications` table, AI daily-brief generation, outbound webhook payloads for Permit.* events, jurisdiction API adapters, email parsing, browser automation, MCP server. Schema and service signatures accept these later without breaking changes.

## Deliverables in this turn

1. One migration creating enums, tables, grants, RLS, trigger, helper function.
2. `src/server/services/permits.server.ts` with full Phase 1 service surface + Phase 2/3 stubs.
3. New `/api/v1/permits/*` + `/api/v1/jurisdictions/*` route files and OpenAPI update.
4. Server-fn wrappers in `artemis.functions.ts` and `api.permits` / `api.jurisdictions` on `api-client.ts`.
5. Nav update + 8 new route files under `src/routes/permits*` + Permits tab on project workspace.
6. Head metadata on each new route.

Confirm and I'll start with the migration.
