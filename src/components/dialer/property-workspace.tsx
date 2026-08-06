import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  ExternalLink,
  Eye,
  Layers,
  Maximize2,
  MapPinned,
  Minus,
  Plus,
  ImagePlus,
} from "lucide-react";

import { FULL_REPORT } from "@/lib/dialer/data";
import { useDialer } from "@/lib/dialer/store";
import { geocodeAddress, useGoogleMapsReady } from "@/lib/dialer/google-maps";
import { DemoTag, MetaRow, ToolButton } from "./primitives";
import { AddressAutocomplete } from "./address-autocomplete";
import { PropertyMap, type MapHandle } from "./property-map";
import { StreetViewPanel } from "./street-view-panel";
import { PropertyIntelligenceCard } from "./property-intelligence-card";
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

const FALLBACK_CENTER = { lat: 33.4484, lng: -112.074 };

export function PropertyWorkspace({ mode = "property" }: { mode?: "property" | "street" }) {
  const { lead, selectedProperty, propertyIntel, selectProperty } = useDialer();
  const [zoom, setZoom] = useState(19);
  const [satellite, setSatellite] = useState(true);
  const [labels, setLabels] = useState(true);
  const [parcelLayer, setParcelLayer] = useState(false);
  const [street, setStreet] = useState(mode === "street");
  const [reportOpen, setReportOpen] = useState(false);
  const [addViewOpen, setAddViewOpen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const mapHandle = useRef<MapHandle | null>(null);
  const mapsReady = useGoogleMapsReady();

  useEffect(() => {
    setStreet(mode === "street");
  }, [mode]);

  /* Resolve the lead's stored address to coordinates the first time. */
  useEffect(() => {
    if (selectedProperty || !mapsReady) return;
    let cancelled = false;
    void (async () => {
      try {
        const geo = await geocodeAddress(lead.addressQuery);
        if (!cancelled && geo) selectProperty(geo);
      } catch {
        /* fallback placeholder stays visible */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lead.addressQuery, selectedProperty, selectProperty, mapsReady]);

  const center = selectedProperty
    ? { lat: selectedProperty.lat, lng: selectedProperty.lng }
    : FALLBACK_CENTER;

  const recenter = useCallback(() => {
    setZoom(19);
    mapHandle.current?.panTo(center.lat, center.lng, 19);
  }, [center.lat, center.lng]);

  const view = useMemo(
    () => lead.views.find((v) => v.id === "satellite") ?? lead.views[0]!,
    [lead.views],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <AddressAutocomplete
          value={selectedProperty?.formattedAddress ?? lead.addressQuery}
          onSelect={(p) => {
            selectProperty(p);
            setStreet(false);
            setSatellite(true);
            setZoom(20);
            mapHandle.current?.panTo(p.lat, p.lng, 20);
          }}
          className="min-w-[280px] flex-1"
        />
        <div className="flex items-center gap-1.5">
          <ToolButton onClick={() => setZoom((z) => Math.min(21, z + 1))} title="Zoom in">
            <Plus className="size-3.5" />
            <span className="sr-only">Zoom in</span>
          </ToolButton>
          <ToolButton onClick={() => setZoom((z) => Math.max(4, z - 1))} title="Zoom out">
            <Minus className="size-3.5" />
            <span className="sr-only">Zoom out</span>
          </ToolButton>
          <ToolButton onClick={recenter} title="Recenter">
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
                <LayerToggle label="Address label" checked={labels} onChange={setLabels} />
                <LayerToggle
                  label="Parcel outline (demo)"
                  checked={parcelLayer}
                  onChange={setParcelLayer}
                />
                <LayerToggle label="Satellite imagery" checked={satellite} onChange={setSatellite} />
              </div>
            </PopoverContent>
          </Popover>
          <ToolButton
            onClick={() => {
              setStreet(false);
              setSatellite((s) => !s);
            }}
            active={satellite && !street}
            ariaPressed={satellite && !street}
          >
            {satellite ? "Satellite" : "Map"}
          </ToolButton>
          <ToolButton onClick={() => setStreet((s) => !s)} active={street} ariaPressed={street}>
            {street ? <MapPinned className="size-3.5" /> : <Eye className="size-3.5" />}
            {street ? "Map" : "Street View"}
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
        {mapsReady ? (
          street ? (
            <StreetViewPanel
              lat={center.lat}
              lng={center.lng}
              label={lead.address}
              onBackToSatellite={() => {
                setStreet(false);
                setSatellite(true);
              }}
            />
          ) : (
            <PropertyMap
              lat={center.lat}
              lng={center.lng}
              zoom={zoom}
              satellite={satellite}
              label={lead.address}
              onZoomChange={setZoom}
              onReady={(h) => {
                mapHandle.current = h;
              }}
            />
          )
        ) : (
          <>
            <img
              src={view.src}
              alt={`${view.label} view of ${lead.address}`}
              width={1280}
              height={960}
              loading="lazy"
              className="size-full object-cover"
              style={{ filter: satellite ? "none" : "grayscale(0.4) contrast(1.05)" }}
            />
            <div className="absolute inset-x-0 top-0 flex flex-col items-center gap-1 bg-gradient-to-b from-black/85 to-transparent px-4 pb-10 pt-12 text-center">
              <p className="font-display text-[14px] text-foreground">
                Google Maps connection required
              </p>
              <p className="max-w-md text-[11.5px] leading-[1.6] text-muted-foreground">
                Developer setup: add <code className="text-gold">VITE_GOOGLE_MAPS_API_KEY</code> to
                your environment (see <code className="text-gold">.env.example</code>) and enable
                Maps JavaScript, Places, and Geocoding APIs for a domain-restricted key.
              </p>
            </div>
          </>
        )}

        {parcelLayer && !street ? (
          <div
            className="pointer-events-none absolute inset-[16%] rounded-lg border-2 border-dashed border-gold/70"
            aria-hidden="true"
          />
        ) : null}

        {labels ? (
          <div className="pointer-events-none absolute left-3 top-3 max-w-[60%] truncate rounded-lg border border-border bg-background/80 px-2 py-1 font-instrument text-[10px] uppercase tracking-[0.07em] text-foreground backdrop-blur">
            {street ? "Street View" : satellite ? "Satellite" : "Map"} ·{" "}
            {selectedProperty?.formattedAddress ?? lead.address}
          </div>
        ) : null}

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 to-transparent"
          aria-hidden="true"
        />
        <PropertyIntelligenceCard intel={propertyIntel} onOpenReport={() => setReportOpen(true)} />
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

export function FullReportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lead, propertyIntel, selectedProperty } = useDialer();
  const sections: [string, [string, string][]][] = [
    [
      "Property overview",
      [
        ["Lot size", propertyIntel.lotSize],
        ["Living area", propertyIntel.livingArea],
        ["Year built", propertyIntel.yearBuilt],
        ["Roof type", propertyIntel.roofType],
        ["HOA", propertyIntel.hoa],
        ["Estimated value", propertyIntel.estimatedValue],
        ["Parcel number", propertyIntel.parcelNumber],
        ["Solar suitability", propertyIntel.solarSuitability],
        ["Pool visible", propertyIntel.poolVisible],
        [
          "Coordinates",
          selectedProperty
            ? `${selectedProperty.lat.toFixed(5)}, ${selectedProperty.lng.toFixed(5)}`
            : "—",
        ],
      ],
    ],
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
          <DialogTitle className="font-display text-xl">
            {selectedProperty?.formattedAddress ?? lead.address}
          </DialogTitle>
          <DialogDescription>
            Parcel, ownership, and valuation fields are simulated and awaiting a dedicated
            property-data provider. Google Maps supplies imagery and geocoding only.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[58vh] pr-3">
          <div className={cn("grid gap-3 md:grid-cols-2")}>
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
