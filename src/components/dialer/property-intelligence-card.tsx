import { useState } from "react";
import { Loader2, Minus, Plus, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PropertyIntelExtended } from "@/lib/dialer/property-intel";
import { cn } from "@/lib/utils";
import { DemoTag } from "./primitives";

/**
 * Floating, collapsible Property Intelligence panel.
 * Purely presentational: `intel` may later come from a county appraiser,
 * ATTOM, Estated, Regrid, or any other provider without UI changes.
 */
export function PropertyIntelligenceCard({
  intel,
  loading = false,
  onOpenReport,
}: {
  intel: PropertyIntelExtended;
  loading?: boolean;
  onOpenReport: () => void;
}) {
  const [open, setOpen] = useState(false);

  const sections: [string, [string, string][]][] = [
    [
      "Overview",
      [
        ["Est. Value", intel.estimatedValue],
        ["Lot Size", intel.lotSize],
        ["Living Area", intel.livingArea],
      ],
    ],
    [
      "Parcel Information",
      [
        ["Parcel #", intel.parcelNumber],
        ["HOA", intel.hoa],
      ],
    ],
    [
      "Structure",
      [
        ["Year Built", intel.yearBuilt],
        ["Roof Type", intel.roofType],
      ],
    ],
    [
      "Solar & Site Analysis",
      [
        ["Solar Suitability", intel.solarSuitability],
        ["Pool Visible", intel.poolVisible],
      ],
    ],
  ];

  const insights = [
    `${intel.poolVisible.toLowerCase().startsWith("yes") ? "Existing pool detected" : "No pool detected"} — position offer accordingly.`,
    `Roof (${intel.roofType.toLowerCase()}) and ${intel.solarSuitability.split("—")[0]?.trim().toLowerCase()} solar exposure support a premium package.`,
    `Built ${intel.yearBuilt} · valued ${intel.estimatedValue} — financing likely qualifies.`,
  ];

  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 z-10 flex max-w-[calc(100%-2rem)] flex-col items-end">
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-white/[0.07] bg-background/75 shadow-float backdrop-blur-xl transition-all duration-[260ms] ease-out",
          open ? "w-[min(30rem,calc(100vw-3rem))]" : "w-auto",
        )}
      >
        {/* Compact tab */}
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <span className="label-caps whitespace-nowrap text-gold">Property Intelligence</span>
          {!open ? (
            loading ? (
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[11.5px] text-muted-foreground">
                <Loader2 className="size-3 animate-spin text-gold" /> Retrieving Property
                Intelligence…
              </span>
            ) : (
              <div className="flex items-center gap-3.5">
                <Mini label="Lot Size" value={intel.lotSize} />
                <Mini label="Est. Value" value={intel.estimatedValue} />
                <Mini label="Year Built" value={intel.yearBuilt} />
              </div>
            )
          ) : null}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Collapse Property Intelligence" : "Expand Property Intelligence"}
            className="press ml-auto grid size-7 shrink-0 place-items-center rounded-lg border border-gold/40 bg-gold/12 text-gold shadow-raised transition-colors hover:border-gold/60 hover:bg-gold/20 active:scale-[0.985]"
          >
            {open ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
          </button>
        </div>

        {/* Expanded body */}
        <div
          className={cn(
            "grid transition-all duration-[260ms] ease-out",
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="max-h-[52vh] overflow-y-auto border-t border-white/[0.06] px-3.5 pb-3.5 pt-3">
              <div className="mb-3">
                <DemoTag>Demo data — not sourced from Google</DemoTag>
              </div>

              {loading ? (
                <div className="flex items-center gap-2 py-6 text-[12.5px] text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-gold" /> Retrieving Property
                  Intelligence…
                </div>
              ) : (
                <div className="space-y-3">
                  {sections.map(([title, rows]) => (
                    <section key={title}>
                      <h3 className="label-caps mb-1.5 text-gold/85">{title}</h3>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                        {rows.map(([label, value]) => (
                          <div key={label} className="min-w-0">
                            <dt className="label-caps">{label}</dt>
                            <dd className="mt-0.5 truncate font-display text-[13.5px] font-medium tracking-[-0.01em] text-foreground">
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  ))}

                  <section>
                    <h3 className="label-caps mb-1.5 flex items-center gap-1.5 text-gold/85">
                      <Sparkles className="size-3" /> AI Insights
                    </h3>
                    <ul className="space-y-1.5">
                      {insights.map((line) => (
                        <li
                          key={line}
                          className="rounded-lg border border-white/[0.06] bg-panel-raised/70 px-2.5 py-1.5 text-[12px] leading-[1.55] text-muted-foreground"
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  </section>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onOpenReport}
                    className="press h-8 w-full rounded-lg border-gold/40 bg-gold/12 font-instrument text-[10px] uppercase tracking-[0.07em] text-gold shadow-raised hover:border-gold/60 hover:bg-gold/20 active:scale-[0.985]"
                  >
                    View Full Report
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="label-caps">{label}</div>
      <div className="mt-0.5 max-w-[9rem] truncate font-display text-[12.5px] font-medium tracking-[-0.01em] text-foreground">
        {value}
      </div>
    </div>
  );
}
