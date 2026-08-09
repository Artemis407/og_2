import { Image, Landmark, Layers3, MonitorPlay, WalletCards } from "lucide-react";
import { useDialer } from "@/lib/dialer/store";

export function PresentationWorkspace() {
  const { lead, hasLead } = useDialer();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mb-4">
        <div className="label-caps text-gold">Lead presentation</div>
        <h2 className="mt-1 font-display text-xl text-foreground">
          {hasLead ? lead.name : "No active lead"}
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {hasLead
            ? `Presentation workspace for lead ${lead.id}. No sales material has been attached yet.`
            : "Presentation content follows the active VICIdial lead automatically."}
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {[
          [Image, "Design concepts", "Renderings and visual concepts"],
          [Layers3, "Options", "Project configurations and comparisons"],
          [Landmark, "Proposal highlights", "Scope, value and key decisions"],
          [WalletCards, "Financing", "Approved customer-facing financing context"],
          [MonitorPlay, "Customer mode", "A distraction-free presentation surface"],
        ].map(([Icon, title, body]) => {
          const C = Icon as typeof Image;
          return (
            <section
              key={String(title)}
              className="rounded-xl border border-border bg-panel-raised p-4"
            >
              <C className="size-4 text-cc-violet" />
              <h3 className="mt-3 text-[13px] font-medium text-foreground">{String(title)}</h3>
              <p className="mt-1 text-[11.5px] text-muted-foreground">{String(body)}</p>
              <div className="mt-4 label-caps">No lead assets</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
