type Props = { onBack: () => void };

/** Etiquetas sobre el dibujo del cráter, en % de su caja (760 × 560). */
const LABELS = [
  { text: "Aterrizaje · 2012", left: "10.3%", top: "23.9%", tone: "text-ink" },
  { text: "Sector boxwork", left: "54.5%", top: "37.9%", tone: "text-[#CDE3DF]" },
  { text: "Mount Sharp · ≈5 km de alto", left: "66.6%", top: "53.9%", tone: "text-ink" },
  { text: "Borde del cráter · ≈154 km", left: "74.2%", top: "14.6%", tone: "text-muted" },
] as const;

function CraterIllustration() {
  return (
    <div className="relative aspect-[760/560] w-[min(760px,92vw)]">
      <svg viewBox="0 0 760 560" className="absolute inset-0 h-full w-full" role="img" aria-label="Cráter Gale con Mount Sharp en el centro">
        <circle cx="380" cy="280" r="244" fill="none" stroke="#7A4334" strokeWidth="10" />
        <circle cx="380" cy="280" r="232" fill="#96543F" stroke="#B9735C" strokeWidth="8" />
        <ellipse cx="404" cy="292" rx="112" ry="88" fill="#A35C46" />
        <ellipse cx="410" cy="284" rx="78" ry="60" fill="#AE6852" stroke="#C08470" strokeWidth="3" />
        <ellipse cx="414" cy="276" rx="36" ry="26" fill="#BB7660" />
        <path d="M232 168 C270 190 300 214 322 236 S352 262 330 284" fill="none" stroke="#ECEAF4" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="232" cy="168" r="7" fill="#ECEAF4" />
        <circle cx="394" cy="244" r="9" fill="#9FCBC4" stroke="#0B0C16" strokeWidth="3" />
      </svg>
      {LABELS.map((l) => (
        <span
          key={l.text}
          className={`absolute whitespace-nowrap rounded-[10px] bg-void/90 px-3 py-2 text-[13px] max-sm:text-[11px] ${l.tone}`}
          style={{ left: l.left, top: l.top }}
        >
          {l.text}
        </span>
      ))}
    </div>
  );
}

export function ExplorePanel({ onBack }: Props) {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 flex items-center justify-center max-sm:items-start max-sm:pt-16">
        <CraterIllustration />
      </div>
      <section className="pointer-events-auto absolute bottom-6 left-6 right-6 flex flex-col gap-3 rounded-[22px] border border-line bg-void/95 p-6 sm:bottom-16 sm:left-20 sm:right-auto sm:w-[420px]">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9FCBC4]">Explorar</p>
        <h2 className="font-display text-[34px] font-bold leading-tight">Cráter Gale</h2>
        <p className="text-[15px] leading-relaxed text-soft">
          Curiosity aterrizó acá en 2012 y desde 2014 sube por las capas de Mount Sharp.
        </p>
        <div className="mt-1.5 flex gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="h-12 rounded-xl border border-line-strong px-[18px] text-[15px] font-medium transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
          >
            Volver
          </button>
          <button
            type="button"
            disabled
            title="Próximamente"
            className="h-12 rounded-xl bg-sage px-5 font-display text-[15px] font-semibold text-void opacity-90"
          >
            Entrar al cráter →
          </button>
        </div>
      </section>
    </div>
  );
}
