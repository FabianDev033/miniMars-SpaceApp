import { type RunState, returnCost } from "~/domain/game/engine";
import { RESERVE_MIN, STREAK_MAX, STREAK_MIN, TANK_MIN } from "~/domain/game/rules";
import { Button } from "../ui/Button";

type Props = { run: RunState; onReturn: () => void; onExit: () => void };

const pct = (min: number) => `${Math.max(0, Math.min(100, (min / TANK_MIN) * 100))}%`;

/** Barra superior: oxígeno (con la reserva y lo que cuesta volver), racha y muestras. */
export function GameHud({ run, onReturn, onExit }: Props) {
  const back = returnCost(run);
  const after = run.o2 - back;
  const danger = after < RESERVE_MIN;
  const streaks = Array.from({ length: STREAK_MAX - STREAK_MIN + 1 }, (_, i) => STREAK_MIN + i);

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line bg-void/80 px-5 py-3 backdrop-blur sm:px-8">
      <button
        type="button"
        onClick={onExit}
        className="order-1 font-display text-[15px] font-bold tracking-tight text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
        aria-label="Salir al inicio"
      >
        MiniMars
      </button>

      <div className="order-3 basis-full lg:order-2 lg:min-w-[260px] lg:flex-1 lg:basis-auto">
        <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
          <span className="text-muted">Oxígeno</span>
          <span className="font-mono text-ink">
            {run.o2} min <span className="text-faint">/ {TANK_MIN}</span>
          </span>
        </div>
        <div className="relative h-2.5 rounded-full bg-[#1C1E30]" role="meter" aria-label="Oxígeno" aria-valuemin={0} aria-valuemax={TANK_MIN} aria-valuenow={run.o2}>
          <div className="absolute inset-y-0 left-0 rounded-full bg-sage transition-[width] duration-500" style={{ width: pct(run.o2) }} />
          {/* Lo que te quedaría al volver ahora. */}
          <div
            className={`absolute inset-y-0 rounded-r-full transition-all duration-500 ${danger ? "bg-[#E3A9B6]/70" : "bg-[#C4BFE6]/45"}`}
            style={{ left: pct(Math.max(0, after)), width: pct(Math.min(run.o2, back)) }}
          />
          <div className="absolute -top-1 bottom-[-4px] w-0.5 rounded bg-[#E3A9B6]" style={{ left: pct(RESERVE_MIN) }} title="Reserva 25 %" />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px]">
          <span className="whitespace-nowrap text-[#E3A9B6]">reserva 25 %</span>
          <span className={danger ? "text-[#E3A9B6]" : "text-muted"}>
            Volver<span className="hidden sm:inline"> desde acá</span>: {back} min → <span className="hidden sm:inline">llegás con </span>{Math.max(0, after)}
          </span>
        </div>
      </div>

      <div className="order-4 flex items-center gap-2 lg:order-3" aria-label={`Racha ${run.streak > 0 ? "+" : ""}${run.streak}`}>
        <span className="text-[12px] text-muted">Racha</span>
        <span className="flex gap-1">
          {streaks.map((n) => (
            <span
              key={n}
              className={`h-2 w-2 rounded-full ${n === 0 ? "bg-line-strong" : n < 0 ? (n >= run.streak ? "bg-[#E3A9B6]" : "bg-[#262A40]") : n <= run.streak ? "bg-sage" : "bg-[#262A40]"}`}
            />
          ))}
        </span>
      </div>

      <div className="order-5 flex items-center gap-4 text-[12px] text-muted lg:order-4">
        <span>
          Muestras <b className="font-mono text-[14px] text-ink">{run.samples}</b>
        </span>
        <span>
          Fotos <b className="font-mono text-[14px] text-ink">{run.photos.length}</b>
        </span>
      </div>

      <Button className="order-2 ml-auto lg:order-5 lg:ml-0" onClick={onReturn} disabled={run.status !== "exploring" || run.at === run.map.baseId}>
        Volver a la base
      </Button>
    </header>
  );
}
