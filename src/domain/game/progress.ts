import type { Face, StopKind } from "./rules";
import { KINDS } from "./rules";

/**
 * Lo que dura entre salidas: créditos de misión, mejoras del traje y del
 * rover, y qué salidas abriste. Las estrellas que traés a la base se vuelven
 * créditos; si te rescatan, se pierden las de esa salida.
 */

export type Trip = {
  name: string;
  place: string;
  /** 1 a 6. */
  diff: number;
  /** Capas de 2 balizas entre la base y la cima. */
  layers: number;
  /** Cuántas veces entra la niebla en el sorteo de cada capa. */
  fog: number;
  /** Ráfagas: la cresta tiene una cara más de polvo. */
  gust: boolean;
  /** Capas donde una de las dos balizas es un refugio. */
  refuge: number[];
  /** Premio por cumplir la misión. */
  bonus: number;
  /** En la cima espera la tormenta. */
  boss?: boolean;
  intro: string;
};

export const TRIPS: Trip[] = [
  { name: "Primeros pasos", place: "Borde del boxwork", diff: 1, layers: 4, fog: 1, gust: false, refuge: [3], bonus: 3, intro: "Una vuelta para calentar las ruedas. Un refugio a mitad de camino." },
  { name: "Las vetas", place: "Pasillo de crestas", diff: 2, layers: 4, fog: 2, gust: false, refuge: [3], bonus: 4, intro: "Más crestas y la primera niebla de verdad." },
  { name: "Niebla baja", place: "Hondonada lila", diff: 3, layers: 5, fog: 3, gust: false, refuge: [3, 5], bonus: 5, intro: "La niebla cubre casi todo. Buen lugar para apostar fuerte." },
  { name: "Paso del viento", place: "Garganta norte", diff: 4, layers: 5, fog: 2, gust: true, refuge: [3], bonus: 6, intro: "Ráfagas: las crestas tienen una cara más de polvo. Un solo refugio." },
  { name: "Las murallas", place: "Boxwork alto", diff: 5, layers: 6, fog: 3, gust: true, refuge: [3, 5], bonus: 8, intro: "La salida más larga. Sin un traje mejorado, el aire no alcanza." },
  { name: "La Cresta Grande", place: "Cima del boxwork", diff: 6, layers: 6, fog: 3, gust: true, refuge: [3, 5], bonus: 12, boss: true, intro: "Arriba vive una tormenta. Juntá 8 estrellas en una sola parada para vencerla." },
];

export type UpgradeId = "tank" | "boots" | "visor" | "shield" | "tune" | "cam";
export type Levels = Record<UpgradeId, number>;
export const NO_LEVELS: Levels = { tank: 0, boots: 0, visor: 0, shield: 0, tune: 0, cam: 0 };

export type Upgrade = { id: UpgradeId; group: "Traje" | "Rover"; name: string; cost: [number, number]; levels: [string, string] };

export const UPGRADES: Upgrade[] = [
  { id: "tank", group: "Traje", name: "Tanque grande", cost: [8, 16], levels: ["11 burbujas de oxígeno", "12 burbujas de oxígeno"] },
  { id: "boots", group: "Traje", name: "Botas", cost: [8, 16], levels: ["Volver: 1 de cada 3 pasos es gratis", "Volver cuesta media burbuja por paso"] },
  { id: "visor", group: "Traje", name: "Visor", cost: [6, 14], levels: ["En la Niebla ves 1 cara antes de tirar", "En la Niebla ves 2 caras"] },
  { id: "shield", group: "Rover", name: "Escudo", cost: [10, 18], levels: ["1 polvo por salida no te saca nada", "2 polvos por salida"] },
  { id: "tune", group: "Rover", name: "Dado afinado", cost: [8, 16], levels: ["Crestas: el resbalón pasa a ser +1", "Ciencia: un resbalón pasa a ser +1"] },
  { id: "cam", group: "Rover", name: "Cámara HD", cost: [6, 14], levels: ["30% de chance de foto un nivel más rara", "60% de chance de foto más rara"] },
];
export const MAX_LEVEL = 2;

/** Burbujas al salir. */
export const tankFor = (l: Levels) => 10 + l.tank;

/** Lo que cuesta volver desde `steps` pasos, con las botas. */
export function backCost(steps: number, l: Levels) {
  if (l.boots >= 2) return Math.ceil(steps / 2);
  if (l.boots === 1) return steps - Math.floor(steps / 3);
  return steps;
}

/** Chance de que una foto salga un nivel más rara. */
export const hdChance = (l: Levels) => [0, 0.3, 0.6][l.cam] ?? 0;

/** El dado de cada tipo de baliza según la salida y el dado afinado. */
export function dieFor(kind: StopKind, trip: Trip, l: Levels): Face[] | null {
  const base = KINDS[kind].die;
  if (!base) return null;
  const d = [...base];
  if (kind === "cresta") {
    if (trip.gust) d[2] = "boom";
    if (l.tune >= 1) d[1] = "star";
  }
  if (kind === "ciencia" && l.tune >= 2) d[1] = "star";
  return d;
}

/** La cara que el dado afinado cambió (para marcarla). */
export const isTuned = (kind: string, i: number, l: Levels) => i === 1 && ((kind === "cresta" && l.tune >= 1) || (kind === "ciencia" && l.tune >= 2));

export type Progress = {
  credits: number;
  /** Última salida abierta (índice en `TRIPS`). */
  unlocked: number;
  /** Salida elegida en el hangar. */
  selected: number;
  levels: Levels;
  /** Mejor resultado de cada salida cumplida. */
  best: Record<number, number>;
  done: number[];
};
export const NEW_PROGRESS: Progress = { credits: 0, unlocked: 0, selected: 0, levels: NO_LEVELS, best: {}, done: [] };

export function canBuy(p: Progress, id: UpgradeId) {
  const l = p.levels[id];
  const u = UPGRADES.find((x) => x.id === id)!;
  return l < MAX_LEVEL && p.credits >= u.cost[l]!;
}

export function buy(p: Progress, id: UpgradeId): Progress {
  if (!canBuy(p, id)) return p;
  const u = UPGRADES.find((x) => x.id === id)!;
  const l = p.levels[id];
  return { ...p, credits: p.credits - u.cost[l]!, levels: { ...p.levels, [id]: l + 1 } };
}

export type Settled = { progress: Progress; gained: number; lost: number; unlocked: number | null; prevBest: number };

/** Cobra una salida terminada: suma créditos, guarda el récord y abre la próxima si cumpliste. */
export function settle(p: Progress, trip: number, kind: "mision" | "volviste" | "rescatado", stars: number, lostStars: number): Settled {
  const prevBest = p.best[trip] ?? 0;
  if (kind === "rescatado") return { progress: p, gained: 0, lost: lostStars, unlocked: null, prevBest };
  let next: Progress = { ...p, credits: p.credits + stars };
  let unlocked: number | null = null;
  if (kind === "mision") {
    next = { ...next, best: { ...next.best, [trip]: Math.max(prevBest, stars) }, done: next.done.includes(trip) ? next.done : [...next.done, trip] };
    if (trip === p.unlocked && trip < TRIPS.length - 1) {
      unlocked = trip + 1;
      next = { ...next, unlocked, selected: unlocked };
    }
  }
  return { progress: next, gained: stars, lost: 0, unlocked, prevBest };
}
