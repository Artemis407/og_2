import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in · Artemis Design Portal" },
      { name: "description", content: "Sign in to the Artemis Design Portal for pool designers, sales, and administrators." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/console" });
    });
  }, [navigate]);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName || email.split("@")[0] },
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/console" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto size-8 rounded-[6px] bg-accent ring-4 ring-accent/10" />
          <h1 className="mt-4 font-display text-2xl tracking-tight">Artemis Design Portal</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {mode === "signin" ? "Sign in to continue" : "Create your account"}
          </p>
        </div>
        <div className="space-y-3 rounded-lg bg-surface p-6 ring-1 ring-white/5">
          {mode === "signup" && (
            <input
              value={fullName} onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-sm border border-border bg-surface-raised px-3 py-2 text-sm outline-none focus:border-accent"
            />
          )}
          <input
            type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-sm border border-border bg-surface-raised px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <input
            type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-sm border border-border bg-surface-raised px-3 py-2 text-sm outline-none focus:border-accent"
          />
          {error && <div className="rounded-sm border border-status-critical/30 bg-status-critical/5 p-2 text-[11px] text-status-critical">{error}</div>}
          <button
            disabled={busy}
            onClick={submit}
            className="w-full rounded-sm bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
          >
            {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-[11px] text-muted-foreground hover:text-foreground"
          >
            {mode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
          </button>
        </div>
        <div className="text-center">
          <Link to="/request" className="font-instrument text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground">
            Or submit a design request as a homeowner →
          </Link>
        </div>
      </div>
    </div>
  );
}
