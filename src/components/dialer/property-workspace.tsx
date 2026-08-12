import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  ExternalLink,
  Eye,
  Layers,
  Maximize2,
  MapPinned,
  Loader2,
  AlertTriangle,
  Minus,
  Plus,
  ImagePlus,
} from "lucide-react";

import { FULL_REPORT } from "@/lib/dialer/data";
import { useDialer } from "@/lib/dialer/store";
import { useGoogleMapsReady } from "@/lib/dialer/google-maps";
import { DemoTag, MetaRow, ToolButton } from "./primitives";
import { AddressAutocomplete } from "./address-autocomplete";
import { PropertyMap, type MapHandle } from "./property-map";
import { StreetViewPanel } from "./street-view-panel";
import { PropertyIntelligenceCard } from "./property-intelligence-card";
import { cn } from "@/lib/utils";
import { defaultZoomForLocation, resolveMapDisplayLocation } from "@/lib/dialer/map-location";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";

export function PropertyWorkspace({ mode = "property" }: { mode?: "property" | "street" }) {
  const {
    lead,
    selectedProperty,
    propertyIntel,
    selectProperty,
    effectiveAddress,
    resolveEffectiveAddress,
    propertyLocationState,
    hasLead,
    demoDataEnabled,
    previewMode,
  } = useDialer();
  const demoEnabled = demoDataEnabled || previewMode;
  const [zoom, setZoom] = useState(19);
  const [satellite, setSatellite] = useState(true);
  const [labels, setLabels] = useState(true);
  const [parcelLayer, setParcelLayer] = useState(false);
  const [street, setStreet] = useState(mode === "street");
  const [reportOpen, setReportOpen] = useState(false);
  const [addViewOpen, setAddViewOpen] = useState(false);
  const [mapProviderError, setMapProviderError] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const mapHandle = useRef<MapHandle | null>(null);
  const mapsReady = useGoogleMapsReady();

  useEffect(() => {
    setStreet(mode === "street");
  }, [mode]);

  /* Resolve the effective address to coordinates once per address. */
  useEffect(() => {
    if (!mapsReady) return;
    resolveEffectiveAddress();
  }, [mapsReady, effectiveAddress, resolveEffectiveAddress]);

  const displayLocation = resolveMapDisplayLocation({
    hasActiveLead: hasLead,
    status: propertyLocationState,
    leadLocation: selectedProperty,
  });
  const center = displayLocation ? { lat: displayLocation.lat, lng: displayLocation.lng } : null;
  const displayAddress = displayLocation?.formattedAddress ?? effectiveAddress;

  const recenter = useCallback(() => {
    const nextZoom = defaultZoomForLocation(displayLocation);
    setZoom(nextZoom);
    if (center) mapHandle.current?.panTo(center.lat, center.lng, nextZoom);
  }, [center, displayLocation]);

  useEffect(() => {
    setMapReady(false);
    setMapProviderError(false);
  }, [lead.id, effectiveAddress]);

  useEffect(() => {
    const nextZoom = defaultZoomForLocation(displayLocation);
    setStreet(false);
    setSatellite(true);
    setZoom(nextZoom);
    if (displayLocation) mapHandle.current?.panTo(displayLocation.lat, displayLocation.lng, nextZoom);
  }, [displayLocation]);

  const view = useMemo(
    () => lead.views.find((v) => v.id === "satellite") ?? lead.views[0]!,
    [lead.views],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <AddressAutocomplete
          value={displayAddress}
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
                className="press inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border/80 bg-white/[0.03] px-3 text-[12px] font-medium text-foreground/90 shadow-raised hover:border-border hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                <LayerToggle
                  label="Satellite imagery"
                  checked={satellite}
                  onChange={setSatellite}
                />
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
        {hasLead && propertyLocationState === "no_address" ? (
          <LocationState
            title="No property address"
            detail="This lead does not contain enough address information to locate a property."
            warning
          />
        ) : propertyLocationState === "lead_loaded" || propertyLocationState === "geocoding" ? (
          <LocationState title="Locating property" detail={effectiveAddress} loading />
        ) : propertyLocationState === "geocode_failed" ? (
          <LocationState title="Address could not be resolved" detail={effectiveAddress} warning />
        ) : mapProviderError ? (
          <LocationState
            title="Map provider error"
            detail="Google Maps could not render this resolved property."
            warning
          />
        ) : mapsReady && center ? (
          street ? (
            <StreetViewPanel
              lat={center.lat}
              lng={center.lng}
              label={displayAddress}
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
              label={displayAddress}
              onZoomChange={setZoom}
              onReady={(h) => {
                mapHandle.current = h;
                setMapReady(true);
              }}
              onError={() => setMapProviderError(true)}
            />
          )
        ) : propertyLocationState === "resolved" && demoEnabled ? (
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
                Set <code className="text-gold">VITE_GOOGLE_MAPS_API_KEY</code> in the server
                environment (<code className="text-gold">.env.local</code> on the production host)
                and enable Maps JavaScript, Places, Geocoding, and Street View for that
                referrer-restricted key.
              </p>
            </div>
          </>
        ) : propertyLocationState === "resolved" ? (
          <LocationState
            title="Map provider unavailable"
            detail="The address was resolved, but live imagery is not available. No previous customer's map is being shown."
            warning
          />
        ) : (
          <LocationState title="Preparing property map" detail={effectiveAddress} loading />
        )}

        {parcelLayer && !street ? (
          <div
            className="pointer-events-none absolute inset-[16%] rounded-lg border-2 border-dashed border-gold/70"
            aria-hidden="true"
          />
        ) : null}

        {labels ? (
          <div className="pointer-events-none absolute left-3 top-3 max-w-[60%] truncate rounded-lg border border-border bg-background/80 px-2 py-1 text-[11px] font-medium text-foreground backdrop-blur">
            {mapReady ? (street ? "Street View" : satellite ? "Satellite" : "Map") : "Property"} ·{" "}
            {displayAddress}
          </div>
        ) : null}

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 to-transparent"
          aria-hidden="true"
        />
        <PropertyIntelligenceCard
          intel={propertyIntel}
          loading={mapsReady && !selectedProperty}
          onOpenReport={() => setReportOpen(true)}
        />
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
            {[
              "Upload from device",
              "Capture from satellite imagery",
              "Import from county records",
            ].map((o) => (
              <div
                key={o}
                className="rounded-lg border border-border bg-panel-raised px-3 py-2.5 text-[12.5px] text-foreground"
              >
                {o}
                <span className="ml-2 text-[11px] font-medium text-muted-foreground">
                  Coming soon
                </span>
              </div>
            ))}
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

function LocationState({
  title,
  detail,
  loading,
  warning,
}: {
  title: string;
  detail: string;
  loading?: boolean;
  warning?: boolean;
}) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-background p-6 text-center">
      <div className="max-w-md">
        <span
          className={`mx-auto grid size-11 place-items-center rounded-xl border ${warning ? "border-destructive/40 text-destructive" : "border-gold/30 text-gold"}`}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <AlertTriangle className="size-4" />
          )}
        </span>
        <h3 className="mt-3 font-display text-lg text-foreground">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>
      </div>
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
  const { lead, propertyIntel, selectedProperty, leadState, demoDataEnabled } = useDialer();
  /* Ownership / parcel / roof / solar records have no backend provider yet, so
     the production report shows only what Google Maps actually returned. */
  const report = demoDataEnabled ? FULL_REPORT : { parcel: [], ownership: [], roof: [], solar: [] };
  const sections: [string, [string, string][]][] = [
    [
      "Overview",
      [
        ["Lot size", propertyIntel.lotSize],
        ["Living area", propertyIntel.livingArea],
        ["Year built", propertyIntel.yearBuilt],
        ["Estimated value", propertyIntel.estimatedValue],
        [
          "Coordinates",
          selectedProperty
            ? `${selectedProperty.lat.toFixed(5)}, ${selectedProperty.lng.toFixed(5)}`
            : "—",
        ],
      ],
    ],
    [
      "Parcel",
      [
        ["Parcel number", propertyIntel.parcelNumber],
        ["HOA", propertyIntel.hoa],
        ...(report.parcel as [string, string][]),
      ],
    ],
    ["Ownership", report.ownership as [string, string][]],
    ["Roof", [["Roof type", propertyIntel.roofType], ...(report.roof as [string, string][])]],
    [
      "Solar",
      [
        ["Solar suitability", propertyIntel.solarSuitability],
        ...(report.solar as [string, string][]),
      ],
    ],
  ];

  const aiAnalysis = !demoDataEnabled
    ? [
        "AI property analysis is not connected yet — no automated insight is generated for this address.",
      ]
    : [
        `Pool status — ${propertyIntel.poolVisible}. Position the offer accordingly.`,
        `Valuation ${propertyIntel.estimatedValue} with ${propertyIntel.livingArea} living area supports a premium package and financing approval.`,
        `${propertyIntel.roofType} roof plus ${propertyIntel.solarSuitability.split("—")[0]?.trim().toLowerCase()} exposure — lead with efficiency savings.`,
      ];

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="bottom"
        className="h-[42vh] rounded-t-2xl [&>button:first-of-type]:hidden border-border bg-panel/95 p-0 shadow-float backdrop-blur-xl"
      >
        <SheetHeader className="flex-row items-start justify-between gap-4 border-b border-border px-5 py-3.5">
          <div className="min-w-0">
            <SheetTitle className="truncate font-display text-[17px] font-medium tracking-[-0.01em]">
              {selectedProperty?.formattedAddress ?? lead.address}
            </SheetTitle>
            <SheetDescription className="truncate text-[12px]">
              Property report · parcel, ownership, and valuation values are simulated
            </SheetDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <DemoTag>Demo data</DemoTag>
            <button
              type="button"
              onClick={onClose}
              aria-label="Collapse property report"
              title="Collapse report"
              className="press grid size-7 place-items-center rounded-lg border border-gold/40 bg-gold/12 text-gold transition-colors hover:border-gold/60 hover:bg-gold/20 active:scale-[0.98]"
            >
              <Minus className="size-3.5" />
            </button>
          </div>
        </SheetHeader>

        <ScrollArea className="h-[calc(42vh-72px)]">
          <div className="grid gap-3.5 p-5 md:grid-cols-2 xl:grid-cols-3">
            {sections.map(([title, rows]) => (
              <section
                key={title}
                className="rounded-xl border border-border panel-raised-surface p-4 shadow-panel"
              >
                <h3 className="label-caps mb-2 text-gold">{title}</h3>
                <dl>
                  {rows.map(([k, v]) => (
                    <MetaRow key={k} label={k} value={v} />
                  ))}
                </dl>
              </section>
            ))}

            <section className="rounded-xl border border-border panel-raised-surface p-4 shadow-panel">
              <h3 className="label-caps mb-2 text-gold">AI Analysis</h3>
              <ul className="space-y-1.5">
                {aiAnalysis.map((line) => (
                  <li
                    key={line}
                    className="rounded-lg border border-border/70 px-2.5 py-1.5 text-[12px] leading-[1.55] text-muted-foreground"
                  >
                    {line}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-border panel-raised-surface p-4 shadow-panel">
              <h3 className="label-caps mb-2 text-gold">Notes</h3>
              {leadState.notes.length === 0 ? (
                <p className="text-[12px] leading-relaxed text-muted-foreground">
                  No notes recorded for this property yet.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {leadState.notes.slice(0, 5).map((n) => (
                    <li key={n.id} className="rounded-lg border border-border/70 px-2.5 py-1.5">
                      <p className="text-[12px] leading-[1.55] text-foreground/90">{n.body}</p>
                      <span className="label-caps">{n.at}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
