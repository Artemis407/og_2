import { useMemo, useRef, useState } from "react";
import {
  Crosshair,
  ExternalLink,
  Layers,
  Maximize2,
  Minus,
  Plus,
  Search,
  ImagePlus,
} from "lucide-react";

import { FULL_REPORT } from "@/lib/dialer/data";
import { useDialer } from "@/lib/dialer/store";
import { DemoTag, MetaRow, ToolButton } from "./primitives";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";

const MAPS_KEY = import.meta.env["VITE_GOOGLE_MAPS_API_KEY"] as string | undefined;

export function AddressSearch({
  value,
  onSubmit,
  className,
}: {
  value: string;
  onSubmit: (q: string) => void;
  className?: string;
}) {
  const [text, setText] = useState(value);
  return (
    <form
      className={cn("flex items-center gap-2", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSubmit(text.trim());
      }}
    >
      <label className="sr-only" htmlFor="address-search">
        Search address
      </label>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          id="address-search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search an address…"
          className="w-full rounded-lg border border-border bg-panel-raised py-1.5 pl-8 pr-2 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <ToolButton>
        <span className="sr-only">Search</span>
        Locate
      </ToolButton>
    </form>
  );
}

export function PropertyWorkspace({ mode = "property" }: { mode?: "property" | "street" }) {
  const { lead } = useDialer();
  const [query, setQuery] = useState(lead.addressQuery);
  const [zoom, setZoom] = useState(19);
  const [satellite, setSatellite] = useState(true);
  const [viewId, setViewId] = useState("satellite");
  const [labels, setLabels] = useState(true);
  const [parcelLayer, setParcelLayer] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [addViewOpen, setAddViewOpen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);

  const activeView = lead.views.find((v) => v.id === viewId) ?? lead.views[0]!;
  const showMap = viewId === "satellite" || viewId === "parcel";

  const embedSrc = useMemo(() => {
    if (!MAPS_KEY) return null;
    const base =
      mode === "street"
        ? "https://www.google.com/maps/embed/v1/streetview"
        : "https://www.google.com/maps/embed/v1/place";
    const params = new URLSearchParams({ key: MAPS_KEY });
    if (mode === "street") {
      params.set("location", query);
    } else {
      params.set("q", query);
      params.set("zoom", String(zoom));
      params.set("maptype", satellite ? "satellite" : "roadmap");
    }
    return `${base}?${params.toString()}`;
  }, [mode, query, zoom, satellite]);

  const zoomScale = 1 + (zoom - 19) * 0.12;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <AddressSearch value={query} onSubmit={setQuery} className="min-w-[260px] flex-1" />
        <div className="flex items-center gap-1.5">
          <ToolButton onClick={() => setZoom((z) => Math.min(21, z + 1))} title="Zoom in">
            <Plus className="size-3.5" />
            <span className="sr-only">Zoom in</span>
          </ToolButton>
          <ToolButton onClick={() => setZoom((z) => Math.max(16, z - 1))} title="Zoom out">
            <Minus className="size-3.5" />
            <span className="sr-only">Zoom out</span>
          </ToolButton>
          <ToolButton
            onClick={() => {
              setZoom(19);
              setQuery(lead.addressQuery);
            }}
            title="Recenter"
          >
            <Crosshair className="size-3.5" /> Recenter
          </ToolButton>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-panel-raised px-2.5 py-1.5 font-instrument text-[10px] uppercase tracking-[0.07em] text-foreground transition-colors hover:border-gold/40 hover:text-gold outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Layers className="size-3.5" /> Layers
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-56 border-border bg-popover" align="end">
              <div className="label-caps mb-2">Map layers</div>
              <div className="space-y-2.5">
                <LayerToggle label="Street labels" checked={labels} onChange={setLabels} />
                <LayerToggle label="Parcel outline" checked={parcelLayer} onChange={setParcelLayer} />
                <LayerToggle label="Satellite imagery" checked={satellite} onChange={setSatellite} />
              </div>
            </PopoverContent>
          </Popover>
          <ToolButton
            onClick={() => setSatellite((s) => !s)}
            active={satellite}
            ariaPressed={satellite}
          >
            {satellite ? "Satellite" : "Map"}
          </ToolButton>
          <ToolButton
            onClick={() => {
              const el = frameRef.current;
              if (!el) return;
              if (document.fullscreenElement) void document.exitFullscreen();
              else void el.requestFullscreen?.();
            }}
            title="Fullscreen"
          >
            <Maximize2 className="size-3.5" />
            <span className="sr-only">Fullscreen</span>
          </ToolButton>
          <ToolButton tone="gold" onClick={() => setAddViewOpen(true)}>
            <ImagePlus className="size-3.5" /> Add View
          </ToolButton>
        </div>
      </div>

      <div
        ref={frameRef}
        className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-black shadow-float ring-1 ring-inset ring-white/[0.04]"
      >
        {showMap && embedSrc ? (
          <iframe
            title={`${mode === "street" ? "Street view" : "Satellite view"} of ${query}`}
            src={embedSrc}
            className="size-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <img
            src={activeView.src}
            alt={`${activeView.label} view of ${lead.address}`}
            width={1280}
            height={960}
            loading="lazy"
            className="size-full object-cover transition-transform duration-500"
            style={{ transform: `scale(${Math.max(1, zoomScale)})`, filter: satellite ? "none" : "grayscale(0.4) contrast(1.05)" }}
          />
        )}

        {parcelLayer ? (
          <div
            className="pointer-events-none absolute inset-[16%] rounded-lg border-2 border-dashed border-gold/70"
            aria-hidden="true"
          />
        ) : null}

        {labels ? (
          <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-border bg-background/80 px-2 py-1 font-instrument text-[10px] uppercase tracking-[0.07em] text-foreground backdrop-blur">
            {activeView.label} · {query}
          </div>
        ) : null}

        {!MAPS_KEY && showMap ? (
          <div className="pointer-events-none absolute right-3 top-3 rounded-lg border border-border bg-background/85 px-2 py-1 font-instrument text-[9px] uppercase tracking-[0.08em] text-muted-foreground backdrop-blur">
            Mock imagery · add VITE_GOOGLE_MAPS_API_KEY for live maps
          </div>
        ) : null}

        {/* Property intelligence overlay */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 to-transparent" aria-hidden="true" />

        <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-white/[0.07] bg-background/75 p-4 shadow-float backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="label-caps text-gold">Property Intelligence</span>
              <DemoTag />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReportOpen(true)}
              className="press h-8 rounded-lg border-gold/40 bg-gold/12 px-3 font-instrument text-[10px] uppercase tracking-[0.07em] text-gold shadow-raised hover:border-gold/60 hover:bg-gold/20 active:scale-[0.985]"
            >
              View Full Report
            </Button>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 md:grid-cols-3 xl:grid-cols-6">
            <IntelItem label="Lot Size" value={lead.property.lotSize} />
            <IntelItem label="Living Area" value={lead.property.livingArea} />
            <IntelItem label="Year Built" value={lead.property.yearBuilt} />
            <IntelItem label="Roof Type" value={lead.property.roofType} />
            <IntelItem label="HOA" value={lead.property.hoa} />
            <IntelItem label="Est. Value" value={lead.property.estimatedValue} />
          </dl>
        </div>
      </div>

      {/* Thumbnail strip */}
      <div className="flex shrink-0 gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label="Property views">
        {lead.views.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={viewId === v.id}
            onClick={() => setViewId(v.id)}
            className={cn(
              "group shrink-0 overflow-hidden rounded-lg border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              viewId === v.id ? "border-gold/70" : "border-border hover:border-gold/40",
            )}
          >
            <img
              src={v.src}
              alt=""
              width={1280}
              height={960}
              loading="lazy"
              className="h-12 w-20 object-cover opacity-80 group-hover:opacity-100"
            />
            <span
              className={cn(
                "block px-1.5 py-1 font-instrument text-[9px] uppercase tracking-[0.1em]",
                viewId === v.id ? "text-gold" : "text-muted-foreground",
              )}
            >
              {v.label}
            </span>
          </button>
        ))}
      </div>

      <FullReportDialog open={reportOpen} onClose={() => setReportOpen(false)} />

      <Dialog open={addViewOpen} onOpenChange={setAddViewOpen}>
        <DialogContent className="border-border bg-panel sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">Add Property View</DialogTitle>
            <DialogDescription>
              Attach an additional image or document to this property record.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {["Upload from device", "Capture from satellite imagery", "Import from county records"].map(
              (o) => (
                <div
                  key={o}
                  className="rounded-lg border border-border bg-panel-raised px-3 py-2.5 text-[12.5px] text-foreground"
                >
                  {o}
                  <span className="ml-2 font-instrument text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                    Coming soon
                  </span>
                </div>
              ),
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={() => setAddViewOpen(false)}
              className="bg-gold text-primary-foreground hover:bg-gold-soft"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LayerToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-[12px] text-foreground">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

function IntelItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="label-caps">{label}</dt>
      <dd className="mt-0.5 truncate font-display text-[14px] font-medium tracking-[-0.01em] text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function FullReportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lead } = useDialer();
  const sections: [string, [string, string][]][] = [
    ["Property overview", FULL_REPORT.overview as [string, string][]],
    ["Ownership", FULL_REPORT.ownership as [string, string][]],
    ["Parcel", FULL_REPORT.parcel as [string, string][]],
    ["Roof", FULL_REPORT.roof as [string, string][]],
    ["Solar suitability", FULL_REPORT.solar as [string, string][]],
    ["Pool & valuation", FULL_REPORT.valuation as [string, string][]],
    ["Public record", FULL_REPORT.publicRecord as [string, string][]],
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[86vh] border-border bg-panel sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="label-caps text-gold">Property report</span>
            <DemoTag>Prototype values — demo data</DemoTag>
          </div>
          <DialogTitle className="font-display text-xl">{lead.address}</DialogTitle>
          <DialogDescription>
            Aggregated imagery, parcel, and public-record intelligence for the active lead.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[58vh] pr-3">
          <div className="grid gap-3 md:grid-cols-2">
            {sections.map(([title, rows]) => (
              <section key={title} className="rounded-lg border border-border bg-panel-raised p-3">
                <h3 className="label-caps mb-1.5 text-gold">{title}</h3>
                <dl>
                  {rows.map(([k, v]) => (
                    <MetaRow key={k} label={k} value={v} />
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </ScrollArea>
        <DialogFooter className="sm:justify-between">
          <span className="flex items-center gap-1.5 font-instrument text-[10px] uppercase tracking-[0.07em] text-muted-foreground">
            <ExternalLink className="size-3" /> Public sources are simulated
          </span>
          <Button onClick={onClose} className="bg-gold text-primary-foreground hover:bg-gold-soft">
            Close report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
