interface Props {
  className?: string;
}

/** Compass-star Artemis mark, drawn as inline SVG so it stays crisp at any size. */
export function ArtemisMark({ className = "size-9" }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Artemis compass mark">
      <defs>
        <linearGradient id="artemis-mark-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(214 95% 68%)" />
          <stop offset="55%" stopColor="hsl(262 90% 70%)" />
          <stop offset="100%" stopColor="hsl(188 92% 62%)" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="21" fill="none" stroke="url(#artemis-mark-grad)" strokeWidth="1.4" opacity="0.85" />
      <circle cx="24" cy="24" r="15.5" fill="none" stroke="url(#artemis-mark-grad)" strokeWidth="0.7" opacity="0.4" />
      <path
        d="M24 4.5 L27.6 20.4 L43.5 24 L27.6 27.6 L24 43.5 L20.4 27.6 L4.5 24 L20.4 20.4 Z"
        fill="url(#artemis-mark-grad)"
        opacity="0.95"
      />
      <path
        d="M35.5 12.5 L26.6 21.4 M12.5 35.5 L21.4 26.6 M12.5 12.5 L21.4 21.4 M35.5 35.5 L26.6 26.6"
        stroke="url(#artemis-mark-grad)"
        strokeWidth="0.9"
        opacity="0.5"
      />
      <circle cx="24" cy="24" r="2.4" fill="hsl(230 40% 4%)" stroke="url(#artemis-mark-grad)" strokeWidth="1.1" />
    </svg>
  );
}
