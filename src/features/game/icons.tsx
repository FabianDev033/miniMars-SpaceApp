import type { Face } from "~/domain/game/rules";
import type { NodeKind } from "~/domain/game/map";

const PATHS = {
  star: (
    <path
      fill="currentColor"
      stroke="none"
      strokeLinejoin="round"
      d="M12.00 3.00 L14.71 8.87 L21.13 9.63 L16.38 14.02 L17.64 20.37 L12.00 17.21 L6.36 20.37 L7.62 14.02 L2.87 9.63 L9.29 8.87Z"
    />
  ),
  star2: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M8.00 2.60 L9.81 6.51 L14.09 7.02 L10.92 9.95 L11.76 14.18 L8.00 12.07 L4.24 14.18 L5.08 9.95 L1.91 7.02 L6.19 6.51Z"
      />
      <path
        fill="currentColor"
        stroke="none"
        d="M16.20 9.20 L18.01 13.11 L22.29 13.62 L19.12 16.55 L19.96 20.78 L16.20 18.67 L12.44 20.78 L13.28 16.55 L10.11 13.62 L14.39 13.11Z"
      />
    </>
  ),
  star3: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M12.00 1.40 L13.47 4.58 L16.95 4.99 L14.37 7.37 L15.06 10.81 L12.00 9.10 L8.94 10.81 L9.63 7.37 L7.05 4.99 L10.53 4.58Z"
      />
      <path
        fill="currentColor"
        stroke="none"
        d="M6.60 10.60 L8.07 13.78 L11.55 14.19 L8.97 16.57 L9.66 20.01 L6.60 18.30 L3.54 20.01 L4.23 16.57 L1.65 14.19 L5.13 13.78Z"
      />
      <path
        fill="currentColor"
        stroke="none"
        d="M17.40 10.60 L18.87 13.78 L22.35 14.19 L19.77 16.57 L20.46 20.01 L17.40 18.30 L14.34 20.01 L15.03 16.57 L12.45 14.19 L15.93 13.78Z"
      />
    </>
  ),
  x2: (
    <path
      strokeWidth={2.8}
      d="M3.5 8l6 9M9.5 8l-6 9M13.6 10.4a3 3 0 0 1 5.9.6c0 2.6-5.9 3.8-5.9 6.5h6.2"
    />
  ),
  boom: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M6.2 19.5a4.2 4.2 0 0 1-.9-8.3 5.6 5.6 0 0 1 10.6-2.1 4.6 4.6 0 0 1 2.9 8.6 3.4 3.4 0 0 1-2.6 1.8z"
      />
      <circle fill="currentColor" stroke="none" cx="20.6" cy="6" r="1.4" />
      <circle fill="currentColor" stroke="none" cx="3.2" cy="6.8" r="1.1" />
      <circle fill="currentColor" stroke="none" cx="12.5" cy="3" r="1" />
    </>
  ),
  oops: (
    <>
      <path strokeWidth={2.6} d="M17.6 6.6A8 8 0 1 0 19.9 12.6" />
      <path
        fill="currentColor"
        stroke="none"
        d="M19.4 2.6l1.2 2.6 2.4.2-2.1 1.3.5 2.5-2-1.6-2.2 1.2 1-2.3-1.8-1.7 2.5.1z"
      />
      <circle fill="currentColor" stroke="none" cx="16.6" cy="2.6" r="1.1" />
      <circle fill="currentColor" stroke="none" cx="22.4" cy="9.6" r="1" />
      <path
        fill="currentColor"
        stroke="none"
        d="M7.6 11.4a4.6 4.6 0 0 1 3.7-3.9c.8-.1 1 .9.3 1.2a3.4 3.4 0 0 0-2.3 2.7c-.2.8-1.8.9-1.7 0z"
      />
    </>
  ),
  photo: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M3 8.2c0-1 .8-1.7 1.7-1.7h2.6l1.6-2.4h6.2l1.6 2.4h2.6c1 0 1.7.8 1.7 1.7v10c0 1-.8 1.8-1.7 1.8H4.7c-1 0-1.7-.8-1.7-1.8zM12 9.4a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z"
      />
      <circle fill="currentColor" stroke="none" cx="12" cy="13.2" r="1.7" />
    </>
  ),
  mystery: (
    <path
      strokeWidth={2.8}
      d="M8.6 8.8a3.4 3.4 0 1 1 4.8 3.1c-1 .5-1.4 1.1-1.4 2.2M12 18.4h.01"
    />
  ),
  base: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M3 19.5a9 9 0 0 1 18 0zM10.2 19.5v-3.6h3.6v3.6z"
      />
      <path d="M12 10.5V4.5M12 4.5l3.5 1.4L12 7.3" />
    </>
  ),
  cresta: (
    <path
      fill="currentColor"
      stroke="none"
      d="M1.8 19.5l5.6-9.4 3.6 4.7 3.4-5.8 7.8 10.5z"
    />
  ),
  ciencia: (
    <>
      <path d="M9.2 3h5.6M10.4 3.2v5.9L4.6 18.7a1.3 1.3 0 0 0 1.1 2h12.6a1.3 1.3 0 0 0 1.1-2L13.6 9.1V3.2" />
      <path
        fill="currentColor"
        stroke="none"
        d="M7.6 14.2h8.8l3 4.9a1 1 0 0 1-.9 1.4H5.5a1 1 0 0 1-.9-1.4z"
      />
    </>
  ),
  niebla: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M7 12.6a3.6 3.6 0 0 1-.4-7.1 5 5 0 0 1 9.5-.9 3.9 3.9 0 0 1 1.3 7.6c-.3.2-.7.4-1.1.4z"
      />
      <path strokeWidth={2.2} d="M3.5 16.2h11M17.6 16.2h2.9M6 20h12" />
    </>
  ),
  refugio: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M2.5 19.5a9.5 9.5 0 0 1 19 0zM12 11a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"
      />
      <path d="M12 6.5V3" strokeWidth={1.8} />
    </>
  ),
  objetivo: (
    <>
      <path strokeWidth={2.2} d="M6 21.5V3.5" />
      <path fill="currentColor" stroke="none" d="M6 3.6h12.6l-3 4.2 3 4.3H6z" />
    </>
  ),
  jefe: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M6.6 13.5a3.9 3.9 0 0 1-.4-7.7 5.4 5.4 0 0 1 10.3-1 4.2 4.2 0 0 1 1.4 8.2c-.4.3-.8.5-1.3.5z"
      />
      <path
        fill="currentColor"
        stroke="none"
        d="M12.6 14.5L9 19.6h3l-1.2 3.9 4.8-5.9h-3.1l1.6-3.1z"
      />
    </>
  ),
  shield: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M12 2.8l7.6 3.1v5.3c0 4.7-3.2 8.4-7.6 10.4-4.4-2-7.6-5.7-7.6-10.4V5.9zM12 6.4v11.9c2.8-1.6 4.6-4.1 4.6-7.2V8.3z"
    />
  ),
  lock: (
    <>
      <rect
        fill="currentColor"
        stroke="none"
        x="4.5"
        y="10.5"
        width="15"
        height="10.5"
        rx="2.4"
      />
      <path strokeWidth={2.4} d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  check: <path strokeWidth={2.8} d="M5 12.8l4.4 4.4L19 7.6" />,
  tank: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M11 1.8h2v2.4h2v1.4a4.6 4.6 0 0 1 2.6 4.1v8.6a3.6 3.6 0 0 1-3.6 3.6h-4a3.6 3.6 0 0 1-3.6-3.6V9.7A4.6 4.6 0 0 1 9 5.6V4.2h2zM9 11.4v1.8h6v-1.8z"
    />
  ),
  boots: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M6 2.8h6.6v8.6l5.8 3.1c1.6.9 2.2 2.2 2.2 3.6v.5H4.4V4.4c0-.9.7-1.6 1.6-1.6z"
      />
      <path strokeWidth={2.2} d="M4.4 21h16.2" />
    </>
  ),
  visor: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M12 2.6a8.6 8.6 0 0 1 8.6 8.6V16a4.4 4.4 0 0 1-4.4 4.4H7.8A4.4 4.4 0 0 1 3.4 16v-4.8A8.6 8.6 0 0 1 12 2.6zM8.2 9.6a2.2 2.2 0 0 0 0 4.4h7.6a2.2 2.2 0 0 0 0-4.4z"
    />
  ),
  tune: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M7.2 3.5h9.6a3.7 3.7 0 0 1 3.7 3.7v9.6a3.7 3.7 0 0 1-3.7 3.7H7.2a3.7 3.7 0 0 1-3.7-3.7V7.2a3.7 3.7 0 0 1 3.7-3.7zM8.6 7a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM15.4 7a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM8.6 13.8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM15.4 13.8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"
    />
  ),
  cam: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M3 8.2c0-1 .8-1.7 1.7-1.7h2.6l1.6-2.4h6.2l1.6 2.4h2.6c1 0 1.7.8 1.7 1.7v10c0 1-.8 1.8-1.7 1.8H4.7c-1 0-1.7-.8-1.7-1.8zM12 9.4a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z"
      />
      <circle fill="currentColor" stroke="none" cx="12" cy="13.2" r="1.7" />
    </>
  ),
  back: <path strokeWidth={2.4} d="M15 5l-7 7 7 7" />,
  astro: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M12 3.2a7.6 7.6 0 0 1 7.6 7.6v4.6A3.6 3.6 0 0 1 16 19H8a3.6 3.6 0 0 1-3.6-3.6v-4.6A7.6 7.6 0 0 1 12 3.2zM8.6 9.2a2 2 0 0 0 0 4h6.8a2 2 0 0 0 0-4z"
      />
      <path strokeWidth={2.2} d="M7 21.5h10" />
    </>
  ),
  bubble: (
    <>
      <circle cx="12" cy="12" r="8.4" strokeWidth={2.2} />
      <path
        fill="currentColor"
        stroke="none"
        d="M7.4 11.2a4.8 4.8 0 0 1 3.9-4.1c.8-.1 1 .9.3 1.2a3.6 3.6 0 0 0-2.4 2.9c-.2.8-1.9.9-1.8 0z"
      />
    </>
  ),
  help: (
    <path
      strokeWidth={2.4}
      d="M9.3 9.4a2.7 2.7 0 1 1 3.8 2.5c-.7.3-1.1.9-1.1 1.7v.4M12 17.6h.01"
    />
  ),
  soundOn: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M3.5 9.2h3.6l4.9-4.3v14.2l-4.9-4.3H3.5z"
      />
      <path
        strokeWidth={2.1}
        d="M15.6 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4"
      />
    </>
  ),
  soundOff: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M3.5 9.2h3.6l4.9-4.3v14.2l-4.9-4.3H3.5z"
      />
      <path strokeWidth={2.2} d="M15.8 9.6l4.8 4.8M20.6 9.6l-4.8 4.8" />
    </>
  ),
} satisfies Record<string, React.ReactNode>;

export type IconName = keyof typeof PATHS | Face | NodeKind;

/** Íconos del juego: siluetas rellenas (con algún trazo), del color del texto. */
export function Icon({
  name,
  size = 18,
  filled = false,
  className,
}: {
  name: IconName;
  size?: number;
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
