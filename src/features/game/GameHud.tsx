import { type RunState, returnCost } from "~/domain/game/engine";
import { RESERVE_MIN, STREAK_MAX, STREAK_MIN, TANK_MIN } from "~/domain/game/rules";

type Props = { run: RunState; canReturn: boolean; onReturn: () => void; onExit: () => void; onHelp: () => void };

const pct = (min: number) => `${Math.max(0, Math.min(100, (min / TANK_MIN) * 100))}%`;

/** HUD del casco: barra de arriba, oxígeno a la izquierda y Volver abajo a la derecha. */
export function GameHud({ run, canReturn, onReturn, onExit, onHelp }: Props) {
  const back = returnCost(run);
  const after = run.o2 - back;
  const danger = after < RESERVE_MIN;
  const deadEnd = run.status === "exploring" && run.map.nodes[run.at]!.next.length === 0;
  const streaks = Array.from({ length: STREAK_MAX - STREAK_MIN + 1 }, (_, i) => STREAK_MIN + i);
  const place = Math.max(1, run.map.nodes[run.at]!.layer);

  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-10">
        <span className="absolute left-0 top-0 h-[70px] w-[70px] border-l-2 border-t-2 border-[#3E4A63]" />
        <span className="absolute right-0 top-0 h-[70px] w-[70px] border-r-2 border-t-2 border-[#3E4A63]" />
        <span className="absolute bottom-0 left-0 h-[70px] w-[70px] border-b-2 border-l-2 border-[#3E4A63]" />
        <span className="absolute bottom-0 right-0 h-[70px] w-[70px] border-b-2 border-r-2 border-[#3E4A63]" />
      </div>

      <header className="absolute inset-x-0 top-8 flex justify-center px-28">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded bg-void/60 px-4 py-2 font-mono text-xs tracking-[0.1em] text-muted">
          <button
            type="button"
            onClick={onExit}
            aria-label="Salir al inicio"
            className="text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
          >
            MINIMARS
          </button>
          <span className="h-3.5 w-px bg-line-strong" />
          <span>EVA 01 · SECTOR BOXWORK</span>
          <span className="text-[#9FCBC4]">LUGAR {place}/{run.map.layers.length - 1}</span>
          <span className="flex items-center gap-2" aria-label={`Racha ${run.streak > 0 ? "+" : ""}${run.streak}`}>
            RACHA
            <span className="flex gap-1">
              {streaks.map((n) => (
                <span
                  key={n}
                  className={`h-[7px] w-[7px] rounded-full ${n === 0 ? "bg-[#4A4F6A]" : n < 0 ? (n >= run.streak ? "bg-[#E3A9B6]" : "bg-[#262A40]") : n <= run.streak ? "bg-[#9FCBC4]" : "bg-[#262A40]"}`}
                />
              ))}
            </span>
          </span>
          <span>
            MUESTRAS <b className="font-medium text-ink">{run.samples}</b>
          </span>
          <span>
            FOTOS <b className="font-medium text-ink">{run.photos.length}</b>
          </span>
        </div>
      </header>

      <button
        type="button"
        onClick={onHelp}
        aria-label="Cómo se juega"
        className="absolute right-[72px] top-7 flex h-11 w-11 items-center justify-center rounded-full border border-[#3E4A63] bg-[#0B0E17] text-[#9FCBC4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
          <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01" />
        </svg>
      </button>

      <div
        className="absolute left-16 top-[16vh] flex w-[104px] flex-col items-center gap-2.5"
        role="meter"
        aria-label="Oxígeno"
        aria-valuemin={0}
        aria-valuemax={TANK_MIN}
        aria-valuenow={run.o2}
        aria-valuetext={`${run.o2} minutos. Volver cuesta ${back}: llegás con ${Math.max(0, after)}.`}
      >
        <span className="font-mono text-[11px] tracking-[0.1em] text-muted">O₂</span>
        <div className="relative h-[38vh] max-h-[340px] w-3.5 overflow-hidden rounded-full bg-[#121626] shadow-[0_0_0_1px_#2A3146]">
          <div className="absolute inset-x-0 bottom-0 bg-[#3C5E5A] transition-[height] duration-500" style={{ height: pct(run.o2) }} />
          <div
            className={`absolute inset-x-0 bottom-0 transition-[height] duration-500 ${danger ? "bg-[#E3A9B6]" : "bg-[#9FCBC4]"}`}
            style={{ height: pct(Math.max(0, after)) }}
          />
          <div className="absolute inset-x-0 h-0.5 bg-[#E3A9B6]" style={{ bottom: pct(RESERVE_MIN) }} />
        </div>
        <span className="font-display text-[26px] font-semibold">{run.o2}</span>
        <span className="text-center font-mono text-[11px] leading-relaxed text-muted">
          MIN
          <br />
          VUELTA {back}
          <br />
          <span className="text-[#E3A9B6]">RESERVA {RESERVE_MIN}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={onReturn}
        disabled={!canReturn}
        className={`absolute bottom-16 right-[72px] flex min-h-[52px] flex-col items-end gap-0.5 rounded border bg-[#0B0E17]/90 px-[18px] py-2 text-right transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-50 ${deadEnd ? "border-lilac" : danger ? "border-[#E3A9B6]" : "border-[#2A3146]"}`}
      >
        <span className="font-mono text-[13px] tracking-[0.08em]">VOLVER A LA BASE</span>
        <span className={`text-xs ${danger ? "text-[#E3A9B6]" : "text-[#9FCBC4]"}`}>
          {back} min de vuelta · llegás con {Math.max(0, after)}
        </span>
      </button>
    </>
  );
}
