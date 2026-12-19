import type { HomePhase } from "./phase";

/**
 * Marte dibujado en SVG para equipos sin WebGL. No hace el zoom ni el
 * horizonte: se queda fijo y se apaga un poco fuera del home.
 */
export function MarsFallback({ phase }: { phase: HomePhase }) {
  return (
    <div
      aria-hidden
      className="absolute left-1/2 top-[-15vw] aspect-square w-[154vw] -translate-x-1/2 transition-opacity duration-700 landscape:left-[calc(90.3vw-61vh)] landscape:top-[-11vh] landscape:h-[122vh] landscape:w-[122vh] landscape:translate-x-0"
      style={{ opacity: phase === "home" ? 1 : 0.3 }}
    >
      <svg viewBox="0 0 1100 1100" className="h-full w-full">
        <defs>
          <clipPath id="fallback-disc">
            <circle cx="550" cy="550" r="540" />
          </clipPath>
          <mask id="fallback-night">
            <rect width="1100" height="1100" fill="#fff" />
            <circle cx="430" cy="410" r="580" fill="#000" />
          </mask>
        </defs>
        <circle cx="550" cy="550" r="545" fill="none" stroke="#C08470" strokeOpacity=".35" strokeWidth="8" />
        <circle cx="550" cy="550" r="540" fill="#A8604A" />
        <g clipPath="url(#fallback-disc)">
          <path d="M60 470 C220 420 360 520 520 478 S820 396 1060 448 L1060 566 C860 540 712 626 540 604 S240 580 60 606 Z" fill="#8F4F3D" />
          <ellipse cx="330" cy="296" rx="160" ry="70" fill="#96553F" />
          <ellipse cx="640" cy="830" rx="240" ry="92" fill="#93513E" />
          <ellipse cx="770" cy="300" rx="130" ry="58" fill="#B9735C" />
          <ellipse cx="290" cy="770" rx="140" ry="52" fill="#B66F57" />
          <ellipse cx="560" cy="34" rx="190" ry="52" fill="#D8CFC9" />
          <circle cx="300" cy="560" r="22" fill="#93513E" stroke="#7A4334" strokeWidth="4" />
          <rect width="1100" height="1100" fill="#0B0C16" fillOpacity=".42" mask="url(#fallback-night)" />
        </g>
        <circle cx="300" cy="560" r="40" fill="none" stroke="#9FCBC4" strokeWidth="2.5" strokeDasharray="5 7" />
      </svg>
    </div>
  );
}
