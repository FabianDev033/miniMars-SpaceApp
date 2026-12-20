import { type GameMap, generateMap } from "./map";
import { makeRng, randInt } from "./rng";
import { type Face, FACES, KINDS, MEDALS, MISSION_BONUS, type PhotoRarity, REFUGE_REFILL, TANK } from "./rules";

export type RunStatus = "map" | "stop" | "returned" | "rescued";

export type LastRoll = { index: number; face: Face };

export type RunState = {
  seed: number;
  rng: number;
  map: GameMap;
  at: string;
  path: string[];
  /** Burbujas de oxígeno que quedan. */
  o2: number;
  /** Estrellas guardadas en la mochila (no se pierden salvo rescate). */
  bag: number;
  /** Estrellas en juego en la parada actual. */
  pot: number;
  /** Lo que se perdió con el último polvo (para mostrarlo tachado). */
  lost: number;
  /** Llegaste a la cresta grande. */
  mission: boolean;
  status: RunStatus;
  roll: LastRoll | null;
  /** Caras ya vistas de cada dado tapado, por lugar. */
  seen: Record<string, number[]>;
  /** Fotos ganadas en esta salida, en orden. */
  photos: string[];
};

export type RunConfig = {
  /** Ids de fotos por rareza. */
  photoPool?: Partial<Record<PhotoRarity, string[]>>;
  /** Fotos que ya están en el álbum: se prefieren las nuevas. */
  owned?: string[];
};

export function startRun(seed: number): RunState {
  const rng = makeRng(seed);
  const map = generateMap(rng);
  return {
    seed,
    rng: rng.state(),
    map,
    at: map.baseId,
    path: [map.baseId],
    o2: TANK,
    bag: 0,
    pot: 0,
    lost: 0,
    mission: false,
    status: "map",
    roll: null,
    seen: {},
    photos: [],
  };
}

/** Pasos dados desde la base. Volver cuesta una burbuja por cada uno. */
export const returnCost = (s: RunState) => s.path.length - 1;

export function choices(s: RunState) {
  if (s.status !== "map") return [];
  return s.map.nodes[s.at]!.next.map((id) => s.map.nodes[id]!);
}

export const canRoll = (s: RunState) => s.status === "stop" && s.roll?.face !== "boom";
export const canBank = (s: RunState) => s.status === "stop" && s.roll !== null && s.roll.face !== "boom";

export function moveTo(s: RunState, id: string): RunState {
  const node = s.map.nodes[id];
  if (s.status !== "map" || !node || !s.map.nodes[s.at]!.next.includes(id)) return s;
  const next: RunState = { ...s, at: id, path: [...s.path, id], o2: s.o2 - 1, pot: 0, lost: 0, roll: null };
  if (next.o2 <= 0) return rescue(next);
  if (node.kind === "refugio") return { ...next, o2: Math.min(TANK, next.o2 + REFUGE_REFILL) };
  return { ...next, status: "stop", mission: s.mission || node.kind === "objetivo" };
}

export function roll(s: RunState, config: RunConfig = {}): RunState {
  const die = s.map.nodes[s.at]?.die;
  if (!canRoll(s) || !die) return s;
  const rng = makeRng(s.rng);
  const index = randInt(rng, 0, 5);
  const face = die[index]!;
  const seenHere = s.seen[s.at] ?? [];
  let next: RunState = {
    ...s,
    rng: rng.state(),
    roll: { index, face },
    seen: seenHere.includes(index) ? s.seen : { ...s.seen, [s.at]: [...seenHere, index] },
    lost: 0,
  };
  if (face === "boom") next = { ...next, lost: s.pot, pot: 0 };
  else if (face === "oops") next = { ...next, o2: s.o2 - 1 };
  else if (face === "x2") next = { ...next, pot: Math.max(1, s.pot * 2) };
  else next = { ...next, pot: s.pot + FACES[face].stars };

  if (face === "photo") {
    const rarity = KINDS[s.map.nodes[s.at]!.kind as keyof typeof KINDS].photo ?? "comun";
    const photo = pickPhoto(rarity, next.photos, config, rng.next());
    if (photo) next = { ...next, photos: [...next.photos, photo], rng: rng.state() };
  }
  return next.o2 <= 0 ? rescue(next) : next;
}

/** Guardar lo de la parada en la mochila y volver a elegir camino. */
export function bank(s: RunState): RunState {
  if (!canBank(s)) return s;
  return { ...s, bag: s.bag + s.pot, pot: 0, status: "map", roll: null };
}

/** Seguir después de un polvo (lo de la parada ya se perdió). */
export function leaveStop(s: RunState): RunState {
  if (s.status !== "stop" || s.roll?.face !== "boom") return s;
  return { ...s, status: "map", roll: null };
}

export function returnToBase(s: RunState): RunState {
  if (s.status !== "map" || s.at === s.map.baseId) return s;
  const cost = returnCost(s);
  if (s.o2 < cost) return rescue(s);
  return { ...s, o2: s.o2 - cost, status: "returned", path: [...s.path, s.map.baseId] };
}

/** Sin aire: te rescatan. Se pierden las estrellas, las fotos te las quedás. */
function rescue(s: RunState): RunState {
  return { ...s, o2: 0, bag: 0, pot: 0, status: "rescued" };
}

function pickPhoto(rarity: PhotoRarity, have: string[], config: RunConfig, r: number) {
  const pool = rarity === "legendaria" ? [...(config.photoPool?.legendaria ?? []), ...(config.photoPool?.epica ?? [])] : (config.photoPool?.[rarity] ?? []);
  const owned = new Set([...(config.owned ?? []), ...have]);
  const fresh = pool.filter((id) => !owned.has(id));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(r * from.length)];
}

export type RunSummary = { kind: "mision" | "volviste" | "rescatado"; stars: number; medals: number };

export function summarize(s: RunState): RunSummary {
  if (s.status === "rescued") return { kind: "rescatado", stars: 0, medals: 0 };
  const stars = s.bag + (s.mission ? MISSION_BONUS : 0);
  return { kind: s.mission ? "mision" : "volviste", stars, medals: MEDALS.filter((m) => stars >= m).length };
}
