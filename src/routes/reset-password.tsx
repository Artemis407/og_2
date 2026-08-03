import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { ArtemisMark } from "@/components/site/artemis-mark";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a New Password — Artemis" },
      { name: "description", content: "Set a new password for your Artemis portal account." },
      { property: "og:title", content: "Reset Password — Artemis" },
      { property: "og:description", content: "Set a new Artemis portal password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().min(8, "Password must be at least 8 characters").max(128).safeParse(password);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (password !== confirm) return setError("Passwords do not match");
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message);
    setDone(true);
    void navigate({ to: "/console" });
  };

  const field =
    "mt-2 w-full rounded-md border border-site-line bg-white/[0.03] px-3.5 py-3 text-[14px] outline-none focus:border-violet-brand/60 focus:ring-2 focus:ring-violet-brand/30";

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-site px-5 py-16">
      <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-50" aria-hidden="true" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="mx-auto flex w-fit items-center gap-3" aria-label="Artemis home">
          <ArtemisMark className="size-9" />
          <span className="font-display text-lg font-semibold tracking-[0.3em]">ARTEMIS</span>
        </Link>
        <form onSubmit={submit} noValidate className="mt-8 rounded-2xl p-8 site-card glow-brand">
          <h1 className="font-display text-2xl font-semibold">Choose a new password</h1>
          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="pw" className="font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                New password
              </label>
              <input id="pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="pw2" className="font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Confirm password
              </label>
              <input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
            </div>
            {error ? <p role="alert" className="text-[12.5px] text-destructive">{error}</p> : null}
            {done ? <p role="status" className="text-[12.5px] text-emerald-300">Password updated. Opening your workspace…</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-blue-brand via-indigo-brand to-violet-brand px-6 py-3.5 font-instrument text-[11px] uppercase tracking-[0.16em] text-white disabled:opacity-60"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
