import { cn } from "@/lib/utils";

/**
 * The purple Artemis mark used by the public website and the auth gateway.
 * Visual only — the cockpit's own mark is untouched.
 */
export function ArtemisBrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-6 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="artemis-violet-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="55%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5 4.5 29h5.3L16 13.9 22.2 29h5.3L16 2.5Z"
        fill="url(#artemis-violet-mark)"
      />
      <path d="M11.6 22.2h8.8l1.9 4.6h-12.6l1.9-4.6Z" fill="#07080d" />
    </svg>
  );
}
