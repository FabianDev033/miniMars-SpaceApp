import { Button } from "../../ui/Button";

type Props = { onBack: () => void; onEnter: () => void };

/** Etiquetas sobre el dibujo del cráter, en % de su caja (760 × 560). */
const LABELS = [
  { text: "Aterrizaje · 2012", left: "10.3%", top: "23.9%", tone: "text-ink" },
  { text: "Sector boxwork", left: "50%", top: "38.2%", tone: "text-[#CDE3DF]" },
  { text: "Mount Sharp · ≈5 km de alto", left: "63%", top: "54%", tone: "text-ink" },
  { text: "Borde del cráter · ≈154 km", left: "74.2%", top: "14.6%", tone: "text-muted" },
] as const;

/** Marcas alrededor del borde, cada 30°. */
const TICKS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

function CraterIllustration() {
  return (
    <div className="relative aspect-[760/560] w-[min(760px,92vw)]">
      <svg viewBox="0 0 760 560" className="absolute inset-0 h-full w-full" role="img" aria-label="Cráter Gale con Mount Sharp en el centro">
        <circle cx="380" cy="280" r="236" fill="#0B0C16" fillOpacity="0.42" />
        <circle cx="380" cy="280" r="236" fill="none" stroke="#D08A6E" strokeWidth="2.5" />
        <circle cx="380" cy="280" r="222" fill="none" stroke="#D08A6E" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="2 7" />
        {TICKS.map((deg) => {
          const r1 = 244;
          const r2 = deg % 90 === 0 ? 262 : 252;
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={380 + Math.cos(a) * r1}
              y1={280 + Math.sin(a) * r1}
              x2={380 + Math.cos(a) * r2}
              y2={280 + Math.sin(a) * r2}
              stroke="#D08A6E"
              strokeOpacity="0.7"
              strokeWidth="1.5"
            />
          );
        })}
        {/* Mount Sharp como curvas de nivel. */}
        <g fill="none" stroke="#ECEAF4" strokeWidth="1.5">
          <ellipse cx="380" cy="286" rx="122" ry="94" strokeOpacity="0.25" />
          <ellipse cx="381" cy="284" rx="94" ry="72" strokeOpacity="0.4" />
          <ellipse cx="382" cy="282" rx="66" ry="50" strokeOpacity="0.55" />
          <ellipse cx="383" cy="280" rx="38" ry="28" strokeOpacity="0.75" />
          <ellipse cx="384" cy="279" rx="14" ry="10" strokeOpacity="0.9" />
        </g>
        <path d="M232 168 C262 190 284 212 300 236 S318 266 304 290" fill="none" stroke="#ECEAF4" strokeWidth="2.5" strokeDasharray="2 8" strokeLinecap="round" />
        <circle cx="232" cy="168" r="6" fill="#ECEAF4" />
        <circle cx="232" cy="168" r="13" fill="none" stroke="#ECEAF4" strokeOpacity="0.5" />
        <circle cx="360" cy="246" r="8" fill="#9FCBC4" stroke="#0B0C16" strokeWidth="3" />
        <circle cx="360" cy="246" r="16" fill="none" stroke="#9FCBC4" strokeOpacity="0.6" />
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

export function CraterPanel({ onBack, onEnter }: Props) {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 flex items-center justify-center max-sm:items-start max-sm:pt-16">
        <CraterIllustration />
      </div>
      <section className="absolute bottom-6 left-6 right-6 flex flex-col gap-3 rounded-[22px] border border-line bg-void/95 p-6 sm:bottom-16 sm:left-20 sm:right-auto sm:w-[420px]">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9FCBC4]">Explorar</p>
        <h2 className="font-display text-[34px] font-bold leading-tight">Cráter Gale</h2>
        <p className="text-[15px] leading-relaxed text-soft">
          Curiosity aterrizó acá en 2012 y desde 2014 sube por las capas de Mount Sharp.
        </p>
        <div className="mt-1.5 flex gap-2.5">
          <Button onClick={onBack}>Volver</Button>
          <Button tone="sage" onClick={onEnter} autoFocus>
            Entrar al cráter →
          </Button>
        </div>
      </section>
    </div>
  );
}
