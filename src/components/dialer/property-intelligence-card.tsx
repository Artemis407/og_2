import { Button } from "@/components/ui/button";
import type { PropertyIntelExtended } from "@/lib/dialer/property-intel";
import { DemoTag } from "./primitives";

export function PropertyIntelligenceCard({
  intel,
  onOpenReport,
}: {
  intel: PropertyIntelExtended;
  onOpenReport: () => void;
}) {
  const fields: [string, string][] = [
    ["Lot Size", intel.lotSize],
    ["Living Area", intel.livingArea],
    ["Year Built", intel.yearBuilt],
    ["Roof Type", intel.roofType],
    ["HOA", intel.hoa],
    ["Est. Value", intel.estimatedValue],
    ["Parcel #", intel.parcelNumber],
    ["Solar Suitability", intel.solarSuitability],
    ["Pool Visible", intel.poolVisible],
  ];

  return (
    <div className="pointer-events-auto absolute bottom-4 left-4 right-4 rounded-xl border border-white/[0.07] bg-background/75 p-4 shadow-float backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="label-caps text-gold">Property Intelligence</span>
          <DemoTag>Demo data — not sourced from Google</DemoTag>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onOpenReport}
          className="press h-8 rounded-lg border-gold/40 bg-gold/12 px-3 font-instrument text-[10px] uppercase tracking-[0.07em] text-gold shadow-raised hover:border-gold/60 hover:bg-gold/20 active:scale-[0.985]"
        >
          View Full Report
        </Button>
      </div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-2 md:grid-cols-3 xl:grid-cols-5">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="label-caps">{label}</dt>
            <dd className="mt-0.5 truncate font-display text-[14px] font-medium tracking-[-0.01em] text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
