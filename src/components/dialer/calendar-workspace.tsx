import { CalendarDays, Clock3, Link2 } from "lucide-react";
import { useDialer } from "@/lib/dialer/store";

export function CalendarWorkspace() {
  const { lead, hasLead, leadState } = useDialer();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="grid gap-3 lg:grid-cols-[1.3fr_.7fr]">
        <section className="rounded-xl border border-border bg-panel-raised p-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 text-gold" />
            <h2 className="font-display text-lg text-foreground">Lead calendar</h2>
          </div>
          <p className="mt-2 text-[12px] text-muted-foreground">
            {hasLead
              ? `Appointments and follow-ups for ${lead.name} · Lead ${lead.id}`
              : "Calendar context will attach to the active VICIdial lead."}
          </p>
          {leadState.appointment ? (
            <div className="mt-4 rounded-lg border border-live/35 bg-live/[0.06] p-3">
              <div className="text-[13px] text-foreground">
                {leadState.appointment.dateLabel} · {leadState.appointment.time}
              </div>
              <div className="text-[11px] text-muted-foreground">{leadState.appointment.rep}</div>
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-border p-5 text-center text-[12px] text-muted-foreground">
              No appointment recorded for this lead.
            </div>
          )}
        </section>
        <aside className="space-y-3">
          <Card icon={<Clock3 className="size-4" />} title="Follow-ups">
            No scheduled follow-up is available in Artemis data.
          </Card>
          <Card icon={<Link2 className="size-4" />} title="Workspace integration">
            Google Workspace sync is not enabled. No external calendar data is fabricated.
          </Card>
        </aside>
      </div>
    </div>
  );
}
function Card({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-panel-raised p-4">
      <div className="flex items-center gap-2 text-cc-violet">
        {icon}
        <h3 className="text-[13px] font-medium text-foreground">{title}</h3>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">{children}</p>
    </section>
  );
}
