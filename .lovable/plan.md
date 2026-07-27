
# Artemis V1 — API-First Backend

Goal: remove the in-memory `artemis-store` mock layer and stand up a real, versioned REST API under `/api/v1/*` backed by Lovable Cloud (Postgres + Auth + Storage). Frontend consumes only the API. Business logic lives in service modules, not UI. Architecture is shaped so an MCP server can wrap every action later without changes.

## 1. Backend platform

- Enable **Lovable Cloud** (Postgres, Auth, Storage, server functions).
- Auth: email/password + Google to start. BuddyBoss SSO deferred to a later phase (kept as a documented integration point — the auth service already abstracts identity).
- Storage: Lovable Cloud Storage buckets, not S3, for V1. Same interface (`fileService.upload/getSignedUrl`) — swappable to S3 later without touching callers.

## 2. Database schema (single migration)

Tables (all in `public`, RLS enabled, GRANTs to `authenticated` + `service_role`):

- `profiles` (id → auth.users, full_name, email) — auto-created via trigger.
- `user_roles` (user_id, role: `homeowner|designer|sales|admin`) with `has_role()` security-definer fn.
- `homeowners` (id, user_id nullable, name, email, phone, address).
- `design_requests` (id, homeowner_id, project_type, complexity, budget_range, desired_date, description, readiness_score, status: `draft|submitted|info_requested`).
- `projects` (id, number, request_id, homeowner_id, title, address, status enum, priority, complexity, due_date, claimed_by, assigned_designer, assigned_sales, files_count, archived_at).
- `project_files` (id, project_id, kind enum: `survey|house_photo|backyard_photo|sketch|inspiration|attachment|final_design|engineering`, storage_path, uploaded_by, created_at).
- `proposals` (id, project_id, amount, status: `draft|sent|accepted|rejected`, sent_at, decided_at).
- `project_events` (id, project_id, type, actor_id, actor_label, payload jsonb, created_at) — **append-only, no updates or deletes** (RLS blocks both).
- `notifications` (id, user_id, type, project_id, read_at, payload).
- `webhook_endpoints` (id, url, secret, events text[], active).
- `webhook_deliveries` (id, endpoint_id, event_id, status, attempts, last_response, next_retry_at).

## 3. Service layer (server-only)

`src/server/services/*.server.ts` — pure functions, no HTTP concerns:

- `authService` — session lookup, role checks.
- `homeownerService` — CRUD.
- `designRequestService` — create, update, submit, requestInfo, attachFiles.
- `projectService` — create, update, archive, changeStatus, assignDesigner, assignSales.
- `designerQueueService` — listAvailable, claim (enforces one-active rule), release, complete, returnToQueue. Uses a transaction + `SELECT ... FOR UPDATE` on the target project row plus a uniqueness check `(claimed_by, status='in_progress')` to guarantee atomicity.
- `proposalService` — generate/save/send/accept/reject.
- `fileService` — signed upload URLs, presigned reads, kind validation.
- `eventService` — `record(projectId, type, actor, payload)` called by every mutating service. Never called from the UI.
- `notificationService` — in-app rows + email (Lovable managed email if a domain is configured; otherwise the row is created and email is skipped with a log line).
- `webhookService` — enqueue delivery on every event; signed HMAC POST with exponential backoff (3 attempts).

Business rules enforced in services:
- Designer one-active-project: DB constraint + service check.
- Claim removes from every other designer's queue: enforced by status transition (`waiting_for_designer` → `in_progress`) — queue endpoint filters on status.
- Admin override: `assignDesigner`/`assignSales` bypass claim ownership when caller has `admin` role.

## 4. REST API (`/api/v1/*`)

Server routes under `src/routes/api/v1/`. Every route:
- Validates input with Zod.
- Calls a service — never touches the DB directly.
- Emits an event via `eventService` inside the service, not the route.
- Returns JSON `{ data }` or `{ error: { code, message } }`.

Endpoint families exactly matching the spec:
- `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/session`.
- `homeowners` — full CRUD + list.
- `design-requests` — create/get/update/submit/request-info + `POST /:id/attachments`.
- `projects` — CRUD + archive + `POST /:id/status` + `POST /:id/assign-designer` + `POST /:id/assign-sales`.
- `designer-queue` — `GET /`, `POST /:id/claim`, `POST /:id/release`, `POST /:id/complete`, `POST /:id/return`.
- `files` — `POST /upload-url` (kind + project_id → signed URL), `GET /:id`.
- `proposals` — generate/save/send/accept/reject.
- `events` — `GET /projects/:id/events` (read-only timeline).
- `webhooks` — CRUD for endpoints + `GET /deliveries`.
- `GET /openapi.json` — generated OpenAPI 3.1 spec.

Auth model: session cookie for the UI; API keys (`Authorization: Bearer artemis_...`) for external callers, stored hashed in `api_keys` table (added later — session-only for V1 with a stub tenant column so the migration is compatible).

## 5. Events & webhooks

Every state-changing service call ends with `eventService.record(...)` which:
1. Inserts an immutable `project_events` row.
2. Enqueues a `webhook_deliveries` row for each active endpoint subscribed to that event type.

Emitted event types: `DesignRequest.Created`, `DesignRequest.Submitted`, `Project.Created`, `Project.Claimed`, `Project.Assigned`, `Project.StatusChanged`, `Project.Completed`, `Files.Uploaded`, `Proposal.Sent`, `Proposal.Accepted`, `Proposal.Rejected`, `Information.Requested`.

Webhook dispatcher: server route `/api/public/webhooks/dispatch` triggered by pg_cron every minute; picks up pending deliveries with `next_retry_at <= now()`, POSTs with `X-Artemis-Signature: sha256=<hmac>`.

## 6. Notifications

`notificationService.notify(type, userId, projectId, payload)`:
- Always inserts an in-app `notifications` row.
- If Lovable Emails is provisioned, sends a templated email.
- On new design request → fan out to all designers with role `designer`.

## 7. Frontend rewrite

- Delete `src/lib/artemis-store.ts` (mock) and replace with `src/lib/api-client.ts` — typed fetch wrappers, one per endpoint family.
- React Query for all reads (`useSuspenseQuery` from route loaders), mutations for writes with cache invalidation.
- Replace every `artemis.xxx()` call in `routes/index.tsx`, `routes/request.tsx`, `routes/projects.$id.tsx` with API calls.
- Role switcher becomes a dev-only utility that switches the signed-in user; real role comes from `user_roles`.
- Auth wall: routes move under `_authenticated/` except `/auth`, `/request` (public intake for homeowners), and `/api/public/*`.

## 8. OpenAPI

- Zod schemas defined once per endpoint (input + output), reused by the route handler and by an OpenAPI generator (`zod-to-openapi`).
- `GET /api/v1/openapi.json` returns the full spec.
- `/api-config` page renders a Swagger-UI viewer of it (already a placeholder route).

## 9. MCP readiness

- Every service function has: pure inputs, pure outputs, no `Request`/`Response` in its signature, no auth-context reads (auth is passed in as a `{ userId, role }` arg).
- A future `src/routes/api/mcp/*` route can enumerate services and expose each as a tool without touching business logic.

## 10. Rollout order

1. Enable Lovable Cloud + auth screens (`/auth`, `/reset-password`).
2. Migration: schema, RLS, GRANTs, roles, `has_role`, triggers, seed 4 demo users (one per role) + a handful of demo projects via literal INSERTs so the dashboard isn't empty on first load.
3. Service layer + event/notification/webhook plumbing.
4. `/api/v1/*` routes + Zod schemas + OpenAPI generator.
5. Frontend: `api-client.ts`, swap every mock call, wire React Query, auth gate.
6. Swagger UI on `/api-config`; webhook config UI on `/webhooks`.
7. QA pass on the full loop signed in as each role.

## Technical notes

- Server-only modules live under `src/server/services/*.server.ts` — loaded lazily inside route handlers.
- Route files under `src/routes/api/v1/**` use `server.handlers.<METHOD>`; no client component export.
- `process.env` reads live inside handlers, never at module scope.
- The webhook dispatch route is under `/api/public/*` (bypasses auth); the handler verifies a shared cron secret.
- No SSO / no S3 in this pass — both are behind service interfaces so they slot in later without touching routes or UI.

## Out of scope for this pass

- BuddyBoss SSO (auth service is ready for it).
- External S3 (fileService is ready for it).
- MCP server itself (architecture supports it, no route yet).
- Live Swagger UI polish (basic embed only).
