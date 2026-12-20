import { useEffect, useState } from "react";

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function Die({ value, spinning }: { value: number; spinning: boolean }) {
  return (
    <span
      className={`grid h-[88px] w-[88px] grid-cols-3 gap-1 rounded-[14px] border-[1.5px] border-[#9FCBC4] bg-[#0F1A1E]/90 p-[15px] shadow-[0_0_22px_rgba(159,203,196,.3),inset_0_0_12px_rgba(159,203,196,.12)] ${spinning ? "motion-safe:animate-[dice-spin_.3s_linear_infinite]" : ""}`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="flex items-center justify-center">
          {PIPS[value]?.includes(i) && <span className="h-3 w-3 rounded-full bg-[#C9E5E0] shadow-[0_0_8px_#9FCBC4]" />}
        </span>
      ))}
    </span>
  );
}

export type TrayState =
  | { kind: "ready"; good: number; bonus: number }
  | { kind: "rolling"; bonus: number }
  | { kind: "done"; dice: [number, number]; bonus: number; total: number; color: string };

const sign = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n)}`;

/** Bandeja de dados: se tocan para tirar, giran un momento y muestran el total. */
export function DiceTray({ state, onRoll }: { state: TrayState; onRoll: () => void }) {
  const [faces, setFaces] = useState<[number, number]>([3, 4]);

  useEffect(() => {
    if (state.kind !== "rolling") return;
    const id = window.setInterval(() => setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 70);
    return () => window.clearInterval(id);
  }, [state.kind]);

  const shown = state.kind === "done" ? state.dice : faces;

  return (
    <div className="flex w-[400px] flex-col items-center gap-3 rounded-[20px] border border-[#2A3146] bg-[#0B0E17]/90 px-5 py-[18px]">
      <span className="font-mono text-[11px] tracking-[0.14em] text-muted">BANDEJA · 2 DADOS {sign(state.bonus)}</span>
      <div className="flex items-center gap-[18px]">
        <button
          type="button"
          onClick={onRoll}
          disabled={state.kind !== "ready"}
          aria-label="Tirar los dados"
          autoFocus={state.kind === "ready"}
          className="flex gap-4 rounded-[14px] transition-transform enabled:hover:-translate-y-[3px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-default"
        >
          <Die value={shown[0]} spinning={state.kind === "rolling"} />
          <Die value={shown[1]} spinning={state.kind === "rolling"} />
        </button>
        {state.kind === "done" && (
          <span className="min-w-16 font-display text-[34px] font-bold" style={{ color: state.color }}>
            = {state.total}
          </span>
        )}
      </div>
      <span className="font-mono text-xs tracking-[0.12em] text-[#C9E5E0]" aria-live="polite">
        {state.kind === "ready" && `TOCÁ LOS DADOS · NECESITÁS ${state.good}+`}
        {state.kind === "rolling" && "RODANDO…"}
        {state.kind === "done" && `${state.dice[0]} + ${state.dice[1]} ${sign(state.bonus)} DE RACHA Y BONUS`}
      </span>
    </div>
  );
}
