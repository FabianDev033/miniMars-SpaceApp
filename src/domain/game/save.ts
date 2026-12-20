import type { RunState } from "./engine";

/**
 * Guardar la salida en curso. El estado del motor es JSON plano (el azar
 * también: es un número), así que guardarlo es serializarlo. Al volver, la
 * próxima tirada sale igual que antes de cerrar: no se puede "re-tirar"
 * recargando la página.
 */
export const SAVE_VERSION = 2;

type SaveFile = { v: number; savedAt: number; run: RunState };

/** Solo vale la pena guardar una salida que empezó y no terminó. */
export const isResumable = (s: RunState) => (s.status === "map" || s.status === "stop") && s.path.length > 1;

export function serializeRun(run: RunState, now = Date.now()): string {
  const file: SaveFile = { v: SAVE_VERSION, savedAt: now, run };
  return JSON.stringify(file);
}

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === "string");

/** Lee lo guardado. Si está roto, es de otra versión o ya terminó, devuelve null. */
export function parseSave(raw: string | null): { run: RunState; savedAt: number } | null {
  if (!raw) return null;
  try {
    const file = JSON.parse(raw) as Partial<SaveFile>;
    const run = file.run;
    if (file.v !== SAVE_VERSION || !run || typeof run !== "object") return null;
    const nodes = run.map?.nodes;
    if (!nodes || typeof nodes !== "object" || !nodes[run.at] || !nodes[run.map.baseId] || !nodes[run.map.goalId]) return null;
    if (![run.seed, run.rng, run.o2, run.bag, run.pot, run.lost, run.trip, run.shield].every(isNum)) return null;
    if (!run.levels || typeof run.levels !== "object") return null;
    if (!isStrArr(run.path) || !run.path.every((id) => id in nodes) || !isStrArr(run.photos)) return null;
    if (typeof run.seen !== "object" || run.seen === null) return null;
    if (!isResumable(run)) return null;
    return { run, savedAt: isNum(file.savedAt) ? file.savedAt : 0 };
  } catch {
    return null;
  }
}
