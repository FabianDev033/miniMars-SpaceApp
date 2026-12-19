type Props = { onExplore: () => void; onPlay: () => void };

function CompassIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M14.5 7.5l-2 5-5 2 2-5z" fill="currentColor" />
    </svg>
  );
}

function DiceIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <rect x="3" y="3" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="8" cy="8" r="1.6" fill="currentColor" />
      <circle cx="11" cy="11" r="1.6" fill="currentColor" />
      <circle cx="14" cy="14" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function Hero({ onExplore, onPlay }: Props) {
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-10 landscape:justify-center landscape:px-[8.3vw] landscape:pb-0">
      <div className="pointer-events-auto flex max-w-[560px] flex-col gap-4 landscape:gap-7">
        <p className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.16em] text-muted landscape:text-[13px]">
          <span className="h-2 w-2 rounded-full bg-[#C9806A]" />
          Marte · cráter Gale
        </p>
        <h1 className="font-display text-[60px] font-bold leading-[0.95] tracking-[-0.03em] landscape:text-[clamp(72px,8.9vw,128px)]">
          MiniMars
        </h1>
        <p className="max-w-[470px] text-[15px] leading-relaxed text-soft landscape:text-[19px]">
          Recorré Marte con los datos reales de Curiosity, o salí a jugar tu propia expedición.
        </p>
        <div className="mt-2 flex flex-col gap-3 landscape:flex-row landscape:gap-4">
          <button
            type="button"
            onClick={onExplore}
            className="flex h-14 items-center justify-center gap-3 rounded-2xl bg-sage px-7 font-display text-[17px] font-semibold text-void transition-colors hover:bg-[#8BB6AF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink landscape:h-16 landscape:text-lg"
          >
            <CompassIcon />
            Explorar
          </button>
          <button
            type="button"
            onClick={onPlay}
            className="flex h-14 items-center justify-center gap-3 rounded-2xl bg-lilac px-7 font-display text-[17px] font-semibold text-void transition-colors hover:bg-[#B2ACDA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink landscape:h-16 landscape:text-lg"
          >
            <DiceIcon />
            Jugar
          </button>
        </div>
      </div>
      <p className="mt-5 text-center text-[11px] text-faint landscape:absolute landscape:bottom-9 landscape:left-[8.3vw] landscape:mt-0 landscape:text-left landscape:text-xs">
        Imágenes y datos: NASA / JPL-Caltech · Curiosity
      </p>
      <p className="absolute left-[8.3vw] top-9 hidden text-xs text-faint landscape:block">v0.1 · prototipo</p>
    </div>
  );
}
