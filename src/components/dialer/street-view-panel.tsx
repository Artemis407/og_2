import { useEffect, useRef, useState } from "react";
import { EyeOff, Loader2, Satellite } from "lucide-react";

import { findStreetViewPanorama, loadStreetViewLibrary } from "@/lib/dialer/google-maps";
import { ToolButton } from "./primitives";

export function StreetViewPanel({
  lat,
  lng,
  label,
  onBackToSatellite,
}: {
  lat: number;
  lng: number;
  label: string;
  onBackToSatellite?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const panoRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    void (async () => {
      const probe = await findStreetViewPanorama(lat, lng);
      if (cancelled) return;
      if (!probe.available || !hostRef.current) {
        setState("unavailable");
        return;
      }
      try {
        const { StreetViewPanorama } = await loadStreetViewLibrary();
        if (cancelled || !hostRef.current) return;
        const position = { lat: probe.lat!, lng: probe.lng! };
        if (panoRef.current) {
          panoRef.current.setPosition(position);
        } else {
          panoRef.current = new StreetViewPanorama(hostRef.current, {
            position,
            pov: { heading: 0, pitch: 0 },
            zoom: 1,
            addressControl: false,
            fullscreenControl: false,
            motionTracking: false,
            motionTrackingControl: false,
            enableCloseButton: false,
          });
        }
        setState("ready");
      } catch {
        if (!cancelled) setState("unavailable");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lat, lng]);

  return (
    <div className="relative size-full">
      <div ref={hostRef} className="size-full" aria-label={`Street View of ${label}`} />

      {state === "loading" ? (
        <div className="absolute inset-0 grid place-items-center bg-background/75 backdrop-blur-sm">
          <span className="flex items-center gap-2 font-instrument text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin text-gold" /> Checking Street View imagery…
          </span>
        </div>
      ) : null}

      {state === "unavailable" ? (
        <div className="absolute inset-0 grid place-items-center bg-background/90 p-6 text-center">
          <div className="max-w-sm">
            <span className="mx-auto mb-3 grid size-10 place-items-center rounded-full border border-gold/25 bg-gold/[0.07] text-gold">
              <EyeOff className="size-4" />
            </span>
            <p className="font-display text-[15px] text-foreground">No Street View coverage here</p>
            <p className="mt-1 text-[12px] leading-[1.6] text-muted-foreground">
              Google has no panorama within range of {label}. Satellite imagery is still available
              for this property.
            </p>
            {onBackToSatellite ? (
              <div className="mt-4 flex justify-center">
                <ToolButton tone="gold" onClick={onBackToSatellite}>
                  <Satellite className="size-3.5" /> Back to satellite
                </ToolButton>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {state === "ready" && onBackToSatellite ? (
        <div className="absolute right-3 top-3">
          <ToolButton tone="gold" onClick={onBackToSatellite}>
            <Satellite className="size-3.5" /> Satellite view
          </ToolButton>
        </div>
      ) : null}
    </div>
  );
}
