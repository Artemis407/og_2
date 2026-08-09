import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { loadCoreLibrary, loadMapsLibrary, loadMarkerLibrary } from "@/lib/dialer/google-maps";

export type MapHandle = {
  panTo: (lat: number, lng: number, zoom?: number) => void;
};

export function PropertyMap({
  lat,
  lng,
  zoom,
  satellite,
  label,
  onZoomChange,
  onReady,
  onError,
}: {
  lat: number;
  lng: number;
  zoom: number;
  satellite: boolean;
  label: string;
  onZoomChange?: (z: number) => void;
  onReady?: (handle: MapHandle) => void;
  onError?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  /* init once */
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [{ Map }, { Marker }] = await Promise.all([loadMapsLibrary(), loadMarkerLibrary()]);
        await loadCoreLibrary();
        if (cancelled || !hostRef.current) return;
        const map = new Map(hostRef.current, {
          center: { lat, lng },
          zoom,
          mapTypeId: satellite ? "hybrid" : "roadmap",
          tilt: 0,
          disableDefaultUI: true,
          gestureHandling: "greedy",
          draggable: true,
          clickableIcons: false,
        });
        mapRef.current = map;
        markerRef.current = new Marker({ map, position: { lat, lng }, title: label });
        map.addListener("zoom_changed", () => {
          const z = map.getZoom();
          if (typeof z === "number") onZoomChange?.(z);
        });
        onReady?.({
          panTo: (nlat, nlng, nzoom) => {
            map.panTo({ lat: nlat, lng: nlng });
            if (typeof nzoom === "number") map.setZoom(nzoom);
          },
        });
        setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
          onError?.();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* react to prop changes */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.panTo({ lat, lng });
    markerRef.current?.setPosition({ lat, lng });
    markerRef.current?.setTitle(label);
  }, [lat, lng, label]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getZoom() !== zoom) map.setZoom(zoom);
  }, [zoom]);

  useEffect(() => {
    mapRef.current?.setMapTypeId(satellite ? "hybrid" : "roadmap");
  }, [satellite]);

  return (
    <div className="relative size-full">
      <div ref={hostRef} className="size-full" aria-label={`Map of ${label}`} role="application" />
      {loading ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-background/70 backdrop-blur-sm">
          <span className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin text-gold" /> Loading live map…
          </span>
        </div>
      ) : null}
      {failed ? (
        <div className="absolute inset-0 grid place-items-center bg-background/85 p-6 text-center">
          <div>
            <p className="font-display text-[14px] text-foreground">Google Maps failed to load</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Verify the API key’s domain restrictions and that the Maps JavaScript, Places, and
              Geocoding APIs are enabled.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
