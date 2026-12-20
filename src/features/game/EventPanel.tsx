import { AnimatePresence, motion } from "framer-motion";
import type { RunState } from "~/domain/game/engine";
import type { Effect, EventOption, Tier } from "~/domain/game/events";
import { chanceAtLeast } from "~/domain/game/rng";
import { KIND_LABEL } from "./nodeStyle";

type Props = {
  run: RunState;
  /** Opción elegida que espera la tirada de dados. */
  pending: EventOption | null;
  onChoose: (option: EventOption) => void;
  onAck: () => void;
};

export const TIER_STYLE: Record<Tier, { label: string; color: string }> = {
  desastre: { label: "DESASTRE", color: "#E3A9B6" },
  molesto: { label: "MOLESTO", color: "#E3BFA0" },
  calma: { label: "CALMA", color: "#A9A6BD" },
  bueno: { label: "BUENO", color: "#9FCBC4" },
  muyBueno: { label: "MUY BUENO", color: "#9FCBC4" },
  epico: { label: "¡ÉPICO!", color: "#E3C99C" },
};

function effectList(e: Effect, cost: number) {
  const out: string[] = [];
  const o2 = (e.o2 ?? 0) - cost;
  if (o2) out.push(`${o2 > 0 ? "+" : "−"}${Math.abs(o2)} min de O₂`);
  if (e.samples) out.push(`+${e.samples} ${e.samples === 1 ? "muestra" : "muestras"}`);
  if (e.photo) out.push(`foto ${e.photo === "epica" ? "épica" : e.photo === "rara" ? "rara" : "nueva"}`);
  if (e.shortcut) out.push(`la vuelta cuesta −${e.shortcut} min`);
  if (e.streak) out.push(`racha ${e.streak > 0 ? "+" : "−"}${Math.abs(e.streak)}`);
  if (e.objective) out.push("objetivo cumplido");
  return out;
}

const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const mono = "font-mono text-[11px] tracking-[0.12em]";

/** Tarjeta del visor con lo que pasa en el lugar: opciones, espera de la tirada o resultado. */
export function EventPanel({ run, pending, onChoose, onAck }: Props) {
  const event = run.event;
  const res = run.resolution;
  if (!event) return null;
  const chosen = res ? event.options.find((o) => o.id === res.optionId) : undefined;
  const place = run.map.nodes[run.at]!.layer;

  return (
    <section
      aria-live="polite"
      className="absolute right-[72px] top-[112px] flex max-h-[calc(100%-220px)] w-[380px] flex-col gap-3.5 overflow-y-auto rounded-md border border-[#2A3146] bg-[#0B0E17]/90 p-[22px]"
    >
      <span className={`${mono} text-[#9FCBC4]`}>
        ▸ {KIND_LABEL[event.kind].toUpperCase()} · LUGAR {place}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        {!res && !pending && (
          <motion.div key="choose" {...fade} className="flex flex-col gap-3.5">
            <h2 className="font-display text-[26px] font-bold leading-tight">{event.title}</h2>
            <p className="text-[15px] leading-relaxed text-soft">{event.text}</p>
            <div className="flex flex-col gap-2">
              {event.options.map((o, i) => {
                const chance = o.roll ? Math.round(chanceAtLeast(o.roll.good, (o.roll.bonus ?? 0) + run.streak) * 100) : null;
                return (
                  <button
                    key={o.id}
                    type="button"
                    autoFocus={i === 0}
                    onClick={() => onChoose(o)}
                    className={`flex min-h-[52px] items-center gap-3 rounded px-3.5 py-2 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${i === 0 ? "border border-[#9FCBC4] bg-[#0F1A1E] hover:bg-[#13242A]" : "border border-[#2A3146] hover:bg-white/[0.04]"}`}
                  >
                    <span className="flex flex-1 flex-col gap-0.5">
                      <span className="font-semibold text-ink">{o.label}</span>
                      <span className="text-xs text-muted">{o.detail}</span>
                    </span>
                    {chance !== null && (
                      <span className="text-right font-mono leading-tight text-[#9FCBC4]">
                        {chance}%
                        <br />
                        <span className="text-[10px] text-muted">sale bien</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {!res && pending?.roll && (
          <motion.div key="roll" {...fade} className="flex flex-col gap-2.5">
            <h2 className="font-display text-[26px] font-bold leading-tight">{pending.label}</h2>
            <p className="text-[15px] leading-relaxed text-soft">
              Necesitás {pending.roll.good} o más. Con tu racha, la chance es de{" "}
              {Math.round(chanceAtLeast(pending.roll.good, (pending.roll.bonus ?? 0) + run.streak) * 100)} %.
            </p>
            <p className={`${mono} text-xs text-[#C4BFE6]`}>TOCÁ LOS DADOS ↓</p>
          </motion.div>
        )}

        {res && (
          <motion.div key="result" {...fade} className="flex flex-col gap-3">
            <span className="font-mono text-xs tracking-[0.14em]" style={{ color: TIER_STYLE[res.outcome.tier].color }}>
              {TIER_STYLE[res.outcome.tier].label}
              {res.roll && ` · ${res.roll.total}`}
            </span>
            <h2 className="font-display text-[26px] font-bold leading-tight">{res.outcome.title}</h2>
            <p className="text-[15px] leading-relaxed text-soft">{res.outcome.text}</p>
            {effectList(res.outcome.effect, chosen?.cost ?? 0).length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {effectList(res.outcome.effect, chosen?.cost ?? 0).map((t) => (
                  <li key={t} className="rounded-full border border-[#2A3146] px-2.5 py-1 text-xs text-ink">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            {res.pity && <p className="text-[13px] text-[#9FCBC4]">Tanta mala suerte te puso en foco: racha +1.</p>}
            <p className="rounded bg-void/70 px-3 py-2.5 text-[13px] leading-relaxed text-soft">
              <span className="mr-1.5 text-faint">Rover:</span>“{res.outcome.rover}”
            </p>
            <button
              type="button"
              autoFocus
              onClick={onAck}
              className="h-11 self-start rounded border border-lilac bg-[#171629] px-[18px] text-sm text-ink transition-colors hover:bg-[#1F1D36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
            >
              Seguir caminando
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
