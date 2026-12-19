import { type EventDef, type Outcome, eventFor, isBadTier, lookup } from "./events";
import { type GameMap, generateMap } from "./map";
import { makeRng, rollDie } from "./rng";
import { PITY_AFTER, RESERVE_MIN, RETURN_FACTOR, TANK_MIN, clampStreak } from "./rules";

export type Roll = { dice: [number, number]; bonus: number; total: number };

export type Resolution = {
  optionId: string;
  roll: Roll | null;
  outcome: Outcome;
  /** La racha subió sola por mala suerte seguida. */
  pity: boolean;
};

export type RunStatus = "exploring" | "event" | "returned" | "rescued";

export type RunState = {
  seed: number;
  rng: number;
  map: GameMap;
  at: string;
  path: string[];
  /** Minutos de oxígeno que quedan. */
  o2: number;
  /** Minutos caminados desde la base (la vuelta sale de acá). */
  walked: number;
  streak: number;
  samples: number;
  photos: string[];
  objective: boolean;
  badInARow: number;
  status: RunStatus;
  event: EventDef | null;
  resolution: Resolution | null;
};

export type RunConfig = {
  /** Ids de fotos para premiar, por rareza. Se reparten sin repetir. */
  photoPool?: { comun: string[]; rara: string[]; epica: string[] };
};

const EMPTY_POOL = { comun: [], rara: [], epica: [] };

export function startRun(seed: number): RunState {
  const rng = makeRng(seed);
  const map = generateMap(rng);
  return {
    seed,
    rng: rng.state(),
    map,
    at: map.baseId,
    path: [map.baseId],
    o2: TANK_MIN,
    walked: 0,
    streak: 0,
    samples: 0,
    photos: [],
    objective: false,
    badInARow: 0,
    status: "exploring",
    event: null,
    resolution: null,
  };
}

/** Lo que cuesta volver a la base desde donde estás. */
export function returnCost(state: RunState) {
  return Math.round(state.walked * RETURN_FACTOR);
}

/** Lugares a los que podés ir ahora. */
export function choices(state: RunState) {
  if (state.status !== "exploring") return [];
  return state.map.nodes[state.at]!.next.map((id) => state.map.nodes[id]!);
}

export function moveTo(state: RunState, nodeId: string): RunState {
  const node = state.map.nodes[nodeId];
  if (state.status !== "exploring" || !node || !state.map.nodes[state.at]!.next.includes(nodeId)) return state;

  const rng = makeRng(state.rng);
  const next: RunState = {
    ...state,
    at: nodeId,
    path: [...state.path, nodeId],
    o2: state.o2 - node.walk,
    walked: state.walked + node.walk,
    resolution: null,
  };
  if (next.o2 <= 0) return rescue(next);

  const event = eventFor(node.kind, rng);
  return { ...next, rng: rng.state(), event, status: event ? "event" : "exploring" };
}

export function resolve(state: RunState, optionId: string, config: RunConfig = {}): RunState {
  const option = state.event?.options.find((o) => o.id === optionId);
  if (state.status !== "event" || !option || state.resolution) return state;

  const rng = makeRng(state.rng);
  let roll: Roll | null = null;
  let outcome: Outcome;

  if (option.roll) {
    const dice: [number, number] = [rollDie(rng), rollDie(rng)];
    const bonus = (option.roll.bonus ?? 0) + state.streak;
    const total = dice[0] + dice[1] + bonus;
    roll = { dice, bonus, total };
    outcome = lookup(option.roll.table, total);
  } else {
    outcome = option.outcome!;
  }

  const e = outcome.effect;
  const bad = isBadTier(outcome.tier) && Boolean(option.roll);
  const badInARow = bad ? state.badInARow + 1 : 0;
  const pity = badInARow >= PITY_AFTER;

  const pool = config.photoPool ?? EMPTY_POOL;
  const photos = e.photo ? awardPhoto(state.photos, pool[e.photo]) : state.photos;

  const next: RunState = {
    ...state,
    rng: rng.state(),
    o2: Math.min(TANK_MIN, state.o2 - option.cost + (e.o2 ?? 0)),
    walked: Math.max(0, state.walked - (e.shortcut ?? 0)),
    samples: state.samples + (e.samples ?? 0),
    streak: clampStreak(state.streak + (e.streak ?? 0) + (pity ? 1 : 0)),
    badInARow: pity ? 0 : badInARow,
    objective: state.objective || Boolean(e.objective),
    photos,
    resolution: { optionId, roll, outcome, pity },
  };
  return next.o2 <= 0 ? rescue(next) : next;
}

/** Cerrar el resultado del evento y volver al mapa. */
export function acknowledge(state: RunState): RunState {
  if (state.status !== "event" || !state.resolution) return state;
  return { ...state, status: "exploring", event: null, resolution: null };
}

export function returnToBase(state: RunState): RunState {
  if (state.status !== "exploring") return state;
  const o2 = state.o2 - returnCost(state);
  if (o2 <= 0) return rescue({ ...state, o2: 0 });
  return { ...state, o2, walked: 0, status: "returned", path: [...state.path, state.map.baseId] };
}

function rescue(state: RunState): RunState {
  return { ...state, o2: 0, samples: 0, photos: [], status: "rescued", event: null };
}

function awardPhoto(have: string[], pool: string[]) {
  const fresh = pool.find((id) => !have.includes(id));
  return fresh ? [...have, fresh] : have;
}

export type RunSummary = {
  kind: "cumplida" | "volviste" | "justo" | "rescatado";
  o2: number;
  reserveOk: boolean;
};

export function summarize(state: RunState): RunSummary {
  if (state.status === "rescued") return { kind: "rescatado", o2: 0, reserveOk: false };
  const reserveOk = state.o2 >= RESERVE_MIN;
  if (state.objective && reserveOk) return { kind: "cumplida", o2: state.o2, reserveOk };
  return { kind: reserveOk ? "volviste" : "justo", o2: state.o2, reserveOk };
}
