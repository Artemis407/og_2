import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Search } from "lucide-react";

import {
  fetchAddressSuggestions,
  fetchPlaceDetails,
  geocodeAddress,
  useGoogleMapsReady,
  newAutocompleteSession,
  type AddressSuggestion,
  type SelectedProperty,
} from "@/lib/dialer/google-maps";
import { cn } from "@/lib/utils";
import { ToolButton } from "./primitives";

export function AddressAutocomplete({
  value,
  onSelect,
  className,
}: {
  value: string;
  onSelect: (p: SelectedProperty) => void;
  className?: string;
}) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [active, setActive] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const mapsReady = useGoogleMapsReady();
  const wrapRef = useRef<HTMLDivElement>(null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    setText(value);
  }, [value]);

  /* close on outside click */
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  /* debounced suggestions */
  useEffect(() => {
    if (!dirtyRef.current) return;
    const q = text.trim();
    if (!mapsReady || q.length < 3) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const t = window.setTimeout(async () => {
      try {
        const res = await fetchAddressSuggestions(q);
        setItems(res);
        setActive(0);
        setOpen(true);
      } catch {
        setItems([]);
        setError("Address lookup unavailable. Check the Google Maps API key configuration.");
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => window.clearTimeout(t);
  }, [text, mapsReady]);

  const choose = useCallback(
    async (s: AddressSuggestion) => {
      setOpen(false);
      setResolving(true);
      try {
        const details = await fetchPlaceDetails(s.placeId);
        if (details) {
          setText(details.formattedAddress || s.full);
          dirtyRef.current = false;
          onSelect(details);
          await newAutocompleteSession();
        }
      } catch {
        setError("Could not load that address. Try again.");
      } finally {
        setResolving(false);
      }
    },
    [onSelect],
  );

  const submitFreeText = useCallback(async () => {
    const q = text.trim();
    if (!q) return;
    if (items[active] && open) {
      void choose(items[active]!);
      return;
    }
    setResolving(true);
    try {
      const geo = await geocodeAddress(q);
      if (geo) {
        setText(geo.formattedAddress);
        dirtyRef.current = false;
        onSelect(geo);
      } else {
        setError("No matching address found.");
        setOpen(true);
      }
    } catch {
      setError("Geocoding unavailable right now.");
      setOpen(true);
    } finally {
      setResolving(false);
    }
  }, [text, items, active, open, choose, onSelect]);

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submitFreeText();
        }}
      >
        <label className="sr-only" htmlFor="address-search">
          Search address
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            id="address-search"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls="address-suggestions"
            autoComplete="off"
            value={text}
            onChange={(e) => {
              dirtyRef.current = true;
              setText(e.target.value);
            }}
            onFocus={() => items.length > 0 && setOpen(true)}
            onKeyDown={(e) => {
              if (!open || items.length === 0) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => (i + 1) % items.length);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => (i - 1 + items.length) % items.length);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder={mapsReady ? "Search an address…" : "Google Maps connection required"}
            className="w-full rounded-lg border border-border bg-panel-raised py-1.5 pl-8 pr-8 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {loading || resolving ? (
            <Loader2 className="absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 animate-spin text-gold" />
          ) : null}
        </div>
        <ToolButton onClick={() => void submitFreeText()}>
          <span className="sr-only">Search</span>
          Locate
        </ToolButton>
      </form>

      {open && (items.length > 0 || error || (!loading && text.trim().length >= 3)) ? (
        <ul
          id="address-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-border bg-popover shadow-float"
        >
          {error ? (
            <li className="px-3 py-2.5 text-[12px] text-muted-foreground">{error}</li>
          ) : items.length === 0 ? (
            <li className="px-3 py-2.5 text-[12px] text-muted-foreground">
              No matching address found.
            </li>
          ) : (
            items.map((s, i) => (
              <li key={s.placeId} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => void choose(s)}
                  className={cn(
                    "flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors",
                    i === active ? "bg-gold/[0.12]" : "hover:bg-white/[0.03]",
                  )}
                >
                  <MapPin
                    className={cn(
                      "mt-0.5 size-3.5 shrink-0",
                      i === active ? "text-gold" : "text-muted-foreground",
                    )}
                  />
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block truncate text-[12.5px] font-medium",
                        i === active ? "text-gold" : "text-foreground",
                      )}
                    >
                      {s.primary}
                    </span>
                    {s.secondary ? (
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {s.secondary}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
