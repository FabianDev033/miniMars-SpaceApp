import type { Face } from "~/domain/game/rules";
import type { NodeKind } from "~/domain/game/map";

const PATHS = {
  boom: <path d="M12 2.5l1.8 4.6 4.4-2.3-1.6 4.7 4.9.8-4 2.9 3.3 3.7-4.9-.2.4 4.9-3.6-3.3-2.7 4.2-.9-4.9-4.6 1.8 2.4-4.3-4.8-1.2 4.5-2.1-2.7-4.1 4.8 1z" />,
  oops: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 9.5h.01M15.5 9.5h.01M7.5 15.5l1.5-1 1.5 1 1.5-1 1.5 1 1.5-1 1.5 1" />
    </>
  ),
  star: <path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.6l-5.2 2.7 1-5.8L3.5 9.4l5.9-.8z" />,
  star2: (
    <>
      <path d="M10 5.5l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 16.3l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="currentColor" />
      <path d="M19 2.5v5M16.5 5h5" />
    </>
  ),
  star3: (
    <>
      <path d="M10 6l2 4.1 4.5.6-3.3 3.2.8 4.5-4-2.1-4 2.1.8-4.5L3.5 10.7l4.5-.6z" fill="currentColor" />
      <path d="M18.5 2v4.5M16.3 4.2h4.4M20 10v3M18.5 11.5h3" />
    </>
  ),
  x2: <path d="M4 7l6 10M10 7l-6 10M13.5 9.5a3 3 0 0 1 6 0c0 2.5-6 4.5-6 7.5h6" strokeWidth={2} />,
  photo: (
    <>
      <path d="M3.5 8h3.2l1.8-2.8h7l1.8 2.8h3.2v11h-17z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </>
  ),
  mystery: <path d="M8.8 8.8a3.3 3.3 0 1 1 4.6 3c-1 .5-1.4 1.1-1.4 2.2M12 18h.01" strokeWidth={2.2} />,
  base: <path d="M3.5 18.5a8.5 8.5 0 0 1 17 0zM10 18.5v-3.5h4v3.5" />,
  cresta: <path d="M3 19l5.5-9 4 5 3-4.5L21 19z" />,
  ciencia: <path d="M9.5 3h5M10.5 3v6L5 19a1 1 0 0 0 .9 1.5h12.2A1 1 0 0 0 19 19l-5.5-10V3M8 14h8" />,
  niebla: <path d="M3 9c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 14c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M6 19c2-1 4-1 6 0s4 1 6 0" />,
  refugio: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 9.5a4 4 0 0 1 3-2" />
    </>
  ),
  objetivo: <path d="M6 21V4M6 4h11l-2.5 3.5L17 11H6" />,
  astro: <path d="M4.5 12a5.5 5.5 0 0 1 11 0v4h-11zM7.5 11.5h5M10 3v3" />,
  bubble: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 9.5a4 4 0 0 1 3-2" />
    </>
  ),
  help: <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01" />,
  soundOn: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  soundOff: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5" />,
} satisfies Record<string, React.ReactNode>;

export type IconName = keyof typeof PATHS | Face | NodeKind;

/** Íconos de línea del juego, del color del texto. */
export function Icon({ name, size = 18, filled = false, className }: { name: IconName; size?: number; filled?: boolean; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
