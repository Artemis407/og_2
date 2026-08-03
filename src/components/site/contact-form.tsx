import { useState } from "react";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { SERVICES } from "@/lib/site-content";

const schema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(255),
  company: z.string().trim().max(120).optional(),
  service: z.string().trim().max(120),
  message: z.string().trim().min(10, "A little more detail, please").max(2000),
});

export function ContactForm({ compact = false, defaultService = "" }: { compact?: boolean; defaultService?: string }) {
  const [values, setValues] = useState({
    name: "",
    email: "",
    company: "",
    service: defaultService,
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const field =
    "mt-2 w-full rounded-md border border-site-line bg-white/[0.03] px-3.5 py-3 text-[14px] outline-none transition-colors focus:border-violet-brand/60 focus:ring-2 focus:ring-violet-brand/30";
  const label = "font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFailed(false);
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] = issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 700));
      setSent(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="rounded-lg border border-emerald-400/30 bg-emerald-400/5 p-5 text-[14px] text-emerald-200">
        Thanks — your message is in. An Artemis engineer will reply within one business day. Urgent?{" "}
        <a href="tel:+14074500248" className="underline">
          Call 407-450-0248
        </a>
        .
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className={compact ? "space-y-5" : "grid gap-5 sm:grid-cols-2"}>
        <div>
          <label htmlFor="cf-name" className={label}>
            Name
          </label>
          <input id="cf-name" value={values.name} onChange={set("name")} className={field} placeholder="Jordan Ellis" />
          {errors.name ? <p className="mt-1.5 text-[12px] text-destructive">{errors.name}</p> : null}
        </div>
        <div>
          <label htmlFor="cf-email" className={label}>
            Email
          </label>
          <input
            id="cf-email"
            type="email"
            value={values.email}
            onChange={set("email")}
            className={field}
            placeholder="you@company.com"
          />
          {errors.email ? <p className="mt-1.5 text-[12px] text-destructive">{errors.email}</p> : null}
        </div>
        <div>
          <label htmlFor="cf-company" className={label}>
            Company (optional)
          </label>
          <input id="cf-company" value={values.company} onChange={set("company")} className={field} placeholder="Acme Inc." />
        </div>
        <div>
          <label htmlFor="cf-service" className={label}>
            What do you need?
          </label>
          <select id="cf-service" value={values.service} onChange={set("service")} className={field}>
            <option value="">Select a service</option>
            {SERVICES.map((s) => (
              <option key={s.slug} value={s.title}>
                {s.title}
              </option>
            ))}
            <option value="Something else">Something else</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="cf-message" className={label}>
          Project details
        </label>
        <textarea
          id="cf-message"
          rows={compact ? 4 : 6}
          value={values.message}
          onChange={set("message")}
          className={field}
          placeholder="Goals, timeline, current stack…"
        />
        {errors.message ? <p className="mt-1.5 text-[12px] text-destructive">{errors.message}</p> : null}
      </div>
      {failed ? (
        <p role="alert" className="text-[12.5px] text-destructive">
          Something went wrong sending that. Please try again or call 407-450-0248.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-blue-brand via-indigo-brand to-violet-brand px-6 py-3.5 font-instrument text-[11px] uppercase tracking-[0.16em] text-white outline-none transition-shadow duration-300 hover:shadow-[0_0_34px_-6px_hsl(262_90%_66%/0.85)] focus-visible:ring-2 focus-visible:ring-cyan-brand/70 disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        Send Message
      </button>
    </form>
  );
}
