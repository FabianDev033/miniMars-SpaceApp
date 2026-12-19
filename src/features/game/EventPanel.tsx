import { AnimatePresence, motion } from "framer-motion";
import { type RunState, choices } from "~/domain/game/engine";
import type { Effect, Tier } from "~/domain/game/events";
import { chanceAtLeast } from "~/domain/game/rng";
import { Button } from "../ui/Button";
import { Dice } from "./Dice";
import { KIND_HINT, KIND_LABEL, KindIcon } from "./nodeStyle";

type Props = {
  run: RunState;
  onChoose: (optionId: string) => void;
  onAck: () => void;
  onMove: (nodeId: string) => void;
};

const TIER_STYLE: Record<Tier, { label: string; className: string }> = {
  desastre: { label: "Desastre", className: "text-[#E3A9B6]" },
  molesto: { label: "Molesto", className: "text-[#E3BFA0]" },
  calma: { label: "Calma", className: "text-muted" },
  bueno: { label: "Bueno", className: "text-sage" },
  muyBueno: { label: "Muy bueno", className: "text-sage" },
  epico: { label: "¡Épico!", className: "text-[#E3C99C]" },
};

function effectList(e: Effect) {
  const out: string[] = [];
  if (e.o2) out.push(`${e.o2 > 0 ? "+" : "−"}${Math.abs(e.o2)} min de oxígeno`);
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

/** Panel de la derecha: el evento del lugar, su resultado, o los caminos posibles. */
export function EventPanel({ run, onChoose, onAck, onMove }: Props) {
  const event = run.event;
  const res = run.resolution;
  const here = run.map.nodes[run.at]!;
  const next = choices(run);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-[#0E0F1C]/90 p-5 sm:p-6" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {event && !res && (
          <motion.div key={`ev-${run.path.length}`} {...fade} className="flex flex-col gap-4">
            <p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-muted">
              <KindIcon kind={event.kind} size={16} /> {KIND_LABEL[event.kind]}
            </p>
            <h2 className="font-display text-[26px] font-bold leading-tight">{event.title}</h2>
            <p className="text-[15px] leading-relaxed text-soft">{event.text}</p>
            <div className="mt-1 flex flex-col gap-2.5">
              {event.options.map((o, i) => {
                const chance = o.roll ? Math.round(chanceAtLeast(o.roll.good, (o.roll.bonus ?? 0) + run.streak) * 100) : null;
                return (
                  <button
                    key={o.id}
                    type="button"
                    autoFocus={i === 0}
                    onClick={() => onChoose(o.id)}
                    className={`flex items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${i === 0 ? "border-lilac/70 bg-[#171629] hover:bg-[#1F1D36]" : "border-line bg-void/40 hover:bg-white/[0.04]"}`}
                  >
                    <span className="flex-1">
                      <span className="block text-[15px] font-semibold text-ink">{o.label}</span>
                      <span className="block text-[12px] text-muted">{o.detail}</span>
                    </span>
                    {chance !== null && (
                      <span className="text-right">
                        <span className="block font-mono text-[15px] text-[#D6D2F0]">{chance}%</span>
                        <span className="block text-[10px] text-faint">sale bien</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {res && (
          <motion.div key={`res-${run.path.length}`} {...fade} className="flex flex-col gap-4">
            {res.roll && <Dice dice={res.roll.dice} bonus={res.roll.bonus} total={res.roll.total} />}
            <p className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${TIER_STYLE[res.outcome.tier].className}`}>
              {TIER_STYLE[res.outcome.tier].label}
            </p>
            <h2 className="font-display text-[26px] font-bold leading-tight">{res.outcome.title}</h2>
            <p className="text-[15px] leading-relaxed text-soft">{res.outcome.text}</p>
            {effectList(res.outcome.effect).length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {effectList(res.outcome.effect).map((t) => (
                  <li key={t} className="rounded-full border border-line px-3 py-1 text-[12px] text-soft">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            {res.pity && <p className="text-[13px] text-sage">Tanta mala suerte te puso en foco: racha +1.</p>}
            <p className="rounded-xl bg-void/60 px-4 py-3 text-[13px] leading-relaxed text-soft">
              <span className="mr-1.5 text-faint">Rover:</span>“{res.outcome.rover}”
            </p>
            <Button tone="lilac" autoFocus onClick={onAck} className="self-start">
              Seguir →
            </Button>
          </motion.div>
        )}

        {!event && (
          <motion.div key={`map-${run.path.length}`} {...fade} className="flex flex-col gap-4">
            <p className="text-[12px] uppercase tracking-[0.14em] text-muted">{KIND_LABEL[here.kind]}</p>
            <h2 className="font-display text-[26px] font-bold leading-tight">
              {next.length > 0 ? "Elegí el próximo paso" : "Hasta acá llega el camino"}
            </h2>
            <p className="text-[15px] leading-relaxed text-soft">
              {next.length > 0
                ? "Cada paso gasta oxígeno y aleja la base. Volvé con 25 % o más."
                : run.objective
                  ? "Ya tenés los nódulos. Ahora toca volver."
                  : "No hay más caminos desde acá. Toca volver."}
            </p>
            <div className="flex flex-col gap-2.5">
              {next.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onMove(n.id)}
                  className="flex items-center gap-3.5 rounded-xl border border-line bg-void/40 px-4 py-3 text-left transition-colors hover:border-lilac/70 hover:bg-[#171629] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong text-[#D6D2F0]">
                    <KindIcon kind={n.kind} size={18} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[15px] font-semibold">{KIND_LABEL[n.kind]}</span>
                    <span className="block text-[12px] text-muted">{KIND_HINT[n.kind]}</span>
                  </span>
                  <span className="font-mono text-[13px] text-soft">{n.walk} min</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
