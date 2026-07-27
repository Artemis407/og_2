// Shared server-side auth resolution for /api/v1 routes.
// Server-only (filename ends in .server.ts).
import type { Actor } from "@/server/services/artemis.server";

export async function resolveActorFromRequest(request: Request): Promise<Actor> {
  const auth = request.headers.get("authorization");
  const { authService } = await import("@/server/services/artemis.server");
  if (!auth?.startsWith("Bearer ")) return authService.resolveActor(null);
  const token = auth.slice(7);
  if (token.split(".").length !== 3) return authService.resolveActor(null);
  const { createClient } = await import("@supabase/supabase-js");
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data } = await sb.auth.getClaims(token);
  const userId = data?.claims?.sub ?? null;
  return authService.resolveActor(userId);
}

export function requireActor(actor: Actor): Response | null {
  if (!actor.userId) {
    return Response.json(
      { error: { code: "unauthorized", message: "Authentication required" } },
      { status: 401 },
    );
  }
  return null;
}

export function requireRole(actor: Actor, roles: string[]): Response | null {
  if (!actor.role || !roles.includes(actor.role)) {
    return Response.json(
      { error: { code: "forbidden", message: `Requires one of: ${roles.join(", ")}` } },
      { status: 403 },
    );
  }
  return null;
}

export function apiError(message: string, code = "bad_request", status = 400) {
  return Response.json({ error: { code, message } }, { status });
}
