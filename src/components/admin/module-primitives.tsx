import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-4 flex flex-wrap items-start gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-cc-text">{title}</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-cc-muted">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </header>
  );
}

export function StatCards({
  items,
}: {
  items: { label: string; value: string; hint?: string }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="cc-panel p-3.5">
          <p className="cc-label">{item.label}</p>
          <p className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-cc-text">
            {item.value}
          </p>
          {item.hint ? <p className="mt-0.5 text-[11.5px] text-cc-muted">{item.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function Panel({
  title,
  children,
  className,
  actions,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={cn("cc-panel p-4", className)}>
      <header className="mb-3 flex items-center gap-3">
        <h3 className="text-[13.5px] font-semibold text-cc-text">{title}</h3>
        {actions ? <div className="ml-auto">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: (string | ReactNode)[][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                className="border-b border-cc-border-soft pb-2 pr-4 text-[10.5px] font-medium uppercase tracking-[0.12em] text-cc-muted"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="transition-colors hover:bg-white/[0.02]">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className="border-b border-cc-border-soft py-2.5 pr-4 text-[12.5px] text-cc-text"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-[12.5px] text-cc-muted">No records yet.</p>
      ) : null}
    </div>
  );
}

const TONE: Record<string, string> = {
  green: "border-cc-green/30 bg-cc-green/12 text-cc-green",
  amber: "border-cc-amber/30 bg-cc-amber/12 text-cc-amber",
  violet: "border-cc-violet/30 bg-cc-violet/12 text-cc-violet",
  cyan: "border-cc-cyan/30 bg-cc-cyan/12 text-cc-cyan",
  blue: "border-cc-blue/30 bg-cc-blue/12 text-cc-blue",
  red: "border-red-500/30 bg-red-500/12 text-red-400",
  muted: "border-cc-border-soft bg-cc-panel-2 text-cc-muted",
};

export function Pill({ label, tone = "muted" }: { label: string; tone?: keyof typeof TONE }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] whitespace-nowrap",
        TONE[tone] ?? TONE.muted,
      )}
    >
      {label}
    </span>
  );
}

/** Maps common status vocabularies onto a visual tone. */
export function statusTone(status: string): keyof typeof TONE {
  const s = status.toLowerCase();
  if (/(delivered|sent|healthy|verified|done|qualified|appointment|opened|clicked|paid|active)/.test(s))
    return "green";
  if (/(queued|pending|accepted|in progress|follow up|contacted|degraded|open)/.test(s)) return "amber";
  if (/(failed|bounced|rejected|complained|suppressed|opted out|unsubscribed|disqualified|not interested|failing)/.test(s))
    return "red";
  if (/(interested|new)/.test(s)) return "cyan";
  return "muted";
}

export function EmptyModule({ title, description }: { title: string; description: string }) {
  return (
    <div className="cc-panel grid place-items-center p-10 text-center">
      <div className="max-w-md">
        <h3 className="text-[16px] font-semibold text-cc-text">{title}</h3>
        <p className="mt-2 text-[12.5px] leading-relaxed text-cc-muted">{description}</p>
      </div>
    </div>
  );
}
