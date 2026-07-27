import { AppShell } from "./app-shell";

interface PlaceholderPageProps {
  title: string;
  eyebrow: string;
  description: string;
  milestones: string[];
}

export function PlaceholderPage({
  title,
  eyebrow,
  description,
  milestones,
}: PlaceholderPageProps) {
  return (
    <AppShell title={title}>
      <section className="animate-reveal space-y-6">
        <div className="space-y-2">
          <span className="font-instrument text-[10px] uppercase tracking-widest text-accent">
            {eyebrow}
          </span>
          <h1 className="font-display text-3xl tracking-tight">{title}</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-surface p-6 ring-1 ring-white/5 architectural-shadow">
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            Roadmap
          </div>
          <ul className="mt-4 space-y-3">
            {milestones.map((m, i) => (
              <li key={m} className="flex items-start gap-3 text-sm">
                <span className="font-instrument mt-0.5 w-6 text-[11px] text-accent">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-foreground/85">{m}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </AppShell>
  );
}
