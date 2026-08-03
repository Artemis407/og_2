import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck, ArrowRight } from "lucide-react";
import { z } from "zod";
import { ArtemisMark } from "@/components/site/artemis-mark";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — Artemis Portal" },
      { name: "description", content: "Secure sign-in to the Artemis client portal and project workspace." },
      { property: "og:title", content: "Sign In — Artemis Portal" },
      { property: "og:description", content: "Access your Artemis projects, designs, and delivery timeline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (mode === "reset") {
      const parsed = z.string().trim().email().safeParse(email);
      if (!parsed.success) {
        setErrors({ email: "Enter a valid email address" });
        return;
      }
      setErrors({});
      setBusy(true);
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      setStatus(
        error
          ? { kind: "err", msg: error.message }
          : { kind: "ok", msg: "Reset link sent. Check your inbox to choose a new password." },
      );
      return;
    }

    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] = issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      setStatus({ kind: "err", msg: error.message });
      return;
    }
    setStatus({ kind: "ok", msg: "Signed in. Opening your workspace…" });
    void navigate({ to: "/console" });
  };

  const oauth = async (provider: "google" | "azure") => {
    setStatus(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/console` },
    });
    if (error) setStatus({ kind: "err", msg: error.message });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-site px-5 py-16">
      <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-50" aria-hidden="true" />
      <div
        className="pointer-events-none absolute left-1/2 top-0 size-[560px] -translate-x-1/2 rounded-full opacity-40 blur-[130px]"
        style={{ background: "radial-gradient(circle, hsl(262 90% 62% / 0.55), transparent 65%)" }}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md">
        <Link to="/" className="mx-auto flex w-fit items-center gap-3" aria-label="Artemis home">
          <ArtemisMark className="size-9" />
          <span className="font-display text-lg font-semibold tracking-[0.3em]">ARTEMIS</span>
        </Link>

        <div className="mt-8 rounded-2xl p-8 site-card glow-brand">
          <h1 className="font-display text-2xl font-semibold">
            {mode === "signin" ? "Welcome Back to Artemis" : "Reset your password"}
          </h1>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {mode === "signin"
              ? "Sign in to your project workspace and delivery timeline."
              : "We'll email you a secure link to choose a new password."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(errors.email)}
                className="mt-2 w-full rounded-md border border-site-line bg-white/[0.03] px-3.5 py-3 text-[14px] outline-none transition-colors focus:border-violet-brand/60 focus:ring-2 focus:ring-violet-brand/30"
                placeholder="you@company.com"
              />
              {errors.email ? <p className="mt-1.5 text-[12px] text-destructive">{errors.email}</p> : null}
            </div>

            {mode === "signin" ? (
              <div>
                <label
                  htmlFor="password"
                  className="font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
                >
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(errors.password)}
                    className="w-full rounded-md border border-site-line bg-white/[0.03] px-3.5 py-3 pr-11 text-[14px] outline-none transition-colors focus:border-violet-brand/60 focus:ring-2 focus:ring-violet-brand/30"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.password ? <p className="mt-1.5 text-[12px] text-destructive">{errors.password}</p> : null}
              </div>
            ) : null}

            {mode === "signin" ? (
              <div className="flex items-center justify-between text-[12.5px]">
                <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="size-3.5 accent-[hsl(262_90%_66%)]"
                  />
                  Remember me
                </label>
                <button type="button" onClick={() => setMode("reset")} className="text-cyan-brand hover:underline">
                  Forgot password?
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="text-[12.5px] text-cyan-brand hover:underline"
              >
                ← Back to sign in
              </button>
            )}

            {status ? (
              <p
                role="status"
                className={`rounded-md border px-3 py-2.5 text-[12.5px] ${
                  status.kind === "ok"
                    ? "border-emerald-400/30 text-emerald-300"
                    : "border-destructive/40 text-destructive"
                }`}
              >
                {status.msg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-blue-brand via-indigo-brand to-violet-brand px-6 py-3.5 font-instrument text-[11px] uppercase tracking-[0.16em] text-white outline-none transition-shadow duration-300 hover:shadow-[0_0_34px_-6px_hsl(262_90%_66%/0.85)] focus-visible:ring-2 focus-visible:ring-cyan-brand/70 disabled:opacity-60"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {mode === "signin" ? "Sign In" : "Send Reset Link"}
              {!busy ? <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" /> : null}
            </button>
          </form>

          {mode === "signin" ? (
            <>
              <div className="my-6 flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <span className="h-px flex-1 bg-site-line" /> or <span className="h-px flex-1 bg-site-line" />
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => oauth("google")}
                  className="w-full rounded-md border border-site-line px-4 py-3 text-[13px] transition-colors hover:border-violet-brand/50 hover:bg-white/[0.03]"
                >
                  Sign in with Google
                </button>
                <button
                  type="button"
                  onClick={() => oauth("azure")}
                  className="w-full rounded-md border border-site-line px-4 py-3 text-[13px] transition-colors hover:border-violet-brand/50 hover:bg-white/[0.03]"
                >
                  Sign in with Microsoft
                </button>
              </div>
              <p className="mt-6 text-center text-[13px] text-muted-foreground">
                New to Artemis?{" "}
                <Link to="/contact" className="text-cyan-brand hover:underline">
                  Create an account
                </Link>
              </p>
            </>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col items-center gap-2 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-400" /> Secure, encrypted connection
          </span>
          <span className="flex items-center gap-3">
            <Link to="/privacy" className="hover:text-foreground">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              Terms of Service
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
