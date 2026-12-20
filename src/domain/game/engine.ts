import { type GameMap, generateMap } from "./map";
import { type Levels, NO_LEVELS, TRIPS, backCost, hdChance, tankFor } from "./progress";
import { makeRng, randInt } from "./rng";
import { BOSS_TARGET, type Face, FACES, KINDS, MEDALS, type PhotoRarity, REFUGE_REFILL } from "./rules";

export type RunStatus = "map" | "stop" | "returned" | "rescued";

/** `shielded`: el escudo paró ese polvo. `won`: con esa tirada venciste a la tormenta. */
export type LastRoll = { index: number; face: Face; shielded?: boolean; won?: boolean };

export type RunState = {
  seed: number;
  /** Índice de la salida en `TRIPS`. */
  trip: number;
  /** Mejoras con las que saliste. */
  levels: Levels;
  /** Polvos que todavía puede parar el escudo. */
  shield: number;
  /** Venciste a la tormenta. */
  boss: boolean;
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

export function startRun(seed: number, trip = 0, levels: Levels = NO_LEVELS): RunState {
  const rng = makeRng(seed);
  const map = generateMap(rng, TRIPS[trip], levels);
  /* El visor deja ver algunas caras de cada niebla antes de tirar. */
  const seen: Record<string, number[]> = {};
  if (levels.visor) {
    for (const n of Object.values(map.nodes)) {
      if (n.kind !== "niebla") continue;
      const idx = [0, 1, 2, 3, 4, 5];
      for (let i = 5; i > 0; i--) {
        const j = randInt(rng, 0, i);
        [idx[i], idx[j]] = [idx[j]!, idx[i]!];
      }
      seen[n.id] = idx.slice(0, levels.visor);
    }
  }
  return {
    seed,
    trip,
    levels,
    shield: levels.shield,
    boss: false,
    rng: rng.state(),
    map,
    at: map.baseId,
    path: [map.baseId],
    o2: tankFor(levels),
    bag: 0,
    pot: 0,
    lost: 0,
    mission: false,
    status: "map",
    roll: null,
    seen,
    photos: [],
  };
}

/** Lo que cuesta volver: una burbuja por paso dado (menos con las botas). */
export const returnCost = (s: RunState, extra = 0) => backCost(s.path.length - 1 + extra, s.levels);

export const tankOf = (s: RunState) => tankFor(s.levels);
export const atBoss = (s: RunState) => s.map.nodes[s.at]?.kind === "jefe";
/** El último polvo se llevó lo de la parada (el escudo no lo paró). */
export const busted = (s: RunState) => s.roll?.face === "boom" && !s.roll.shielded;

export function choices(s: RunState) {
  if (s.status !== "map") return [];
  return s.map.nodes[s.at]!.next.map((id) => s.map.nodes[id]!);
}

/** En la tormenta se puede reintentar después de un polvo; ya vencida, no se tira más. */
export const canRoll = (s: RunState) => s.status === "stop" && !s.roll?.won && (!busted(s) || atBoss(s));
export const canBank = (s: RunState) => s.status === "stop" && s.roll !== null && !busted(s) && !s.roll.won;

export function moveTo(s: RunState, id: string): RunState {
  const node = s.map.nodes[id];
  if (s.status !== "map" || !node || !s.map.nodes[s.at]!.next.includes(id)) return s;
  const next: RunState = { ...s, at: id, path: [...s.path, id], o2: s.o2 - 1, pot: 0, lost: 0, roll: null };
  if (next.o2 <= 0) return rescue(next);
  if (node.kind === "refugio") return { ...next, o2: Math.min(tankFor(s.levels), next.o2 + REFUGE_REFILL) };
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
  const boss = atBoss(s);
  if (face === "boom" && s.shield > 0) return { ...next, shield: s.shield - 1, roll: { index, face, shielded: true } };
  if (face === "boom") next = { ...next, lost: s.pot, pot: 0, o2: boss ? s.o2 - 1 : s.o2 };
  else if (face === "oops") next = { ...next, o2: s.o2 - 1 };
  else if (face === "x2") next = { ...next, pot: Math.max(1, s.pot * 2) };
  else next = { ...next, pot: s.pot + FACES[face].stars };

  const won = boss && next.pot >= BOSS_TARGET && next.o2 > 0;
  if (won) next = { ...next, bag: next.bag + next.pot, pot: 0, boss: true, mission: true, roll: { index, face, won: true } };
  if (face === "photo" || won) {
    let rarity = won ? "legendaria" : (KINDS[s.map.nodes[s.at]!.kind as keyof typeof KINDS].photo ?? "comun");
    if (rarity !== "legendaria" && rng.next() < hdChance(s.levels)) rarity = RARER[rarity];
    const photo = pickPhoto(rarity, next.photos, config, rng.next());
    if (photo) next = { ...next, photos: [...next.photos, photo] };
    next = { ...next, rng: rng.state() };
  }
  return next.o2 <= 0 ? rescue(next) : next;
}

/** Guardar lo de la parada en la mochila y volver a elegir camino. */
export function bank(s: RunState): RunState {
  if (!canBank(s)) return s;
  return { ...s, bag: s.bag + s.pot, pot: 0, status: "map", roll: null };
}

/** Seguir después de un polvo (lo de la parada ya se perdió), retirarse de la tormenta o seguir después de vencerla. */
export function leaveStop(s: RunState): RunState {
  if (s.status !== "stop" || !(busted(s) || s.roll?.won)) return s;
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

const RARER: Record<PhotoRarity, PhotoRarity> = { comun: "rara", rara: "epica", epica: "legendaria", legendaria: "legendaria" };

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
  const stars = s.bag + (s.mission ? TRIPS[s.trip]!.bonus : 0);
  return { kind: s.mission ? "mision" : "volviste", stars, medals: MEDALS.filter((m) => stars >= m).length };
}
