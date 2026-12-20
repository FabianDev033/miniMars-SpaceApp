import { type Levels, NO_LEVELS, TRIPS, type Trip, dieFor } from "./progress";
import { type Rng, randInt } from "./rng";
import { type Face, type StopKind, mysteryDie } from "./rules";

export type NodeKind = "base" | StopKind;

export type MapNode = {
  id: string;
  /** 0 = base, el último = la cima (cresta grande o tormenta). */
  layer: number;
  /** Posición horizontal de 0 a 1 (solo para dibujar). */
  x: number;
  kind: NodeKind;
  /** Lugares a los que se puede ir desde acá. */
  next: string[];
  /** Caras del dado de esta parada (null en la base y el refugio). */
  die: Face[] | null;
};

export type GameMap = {
  nodes: Record<string, MapNode>;
  layers: string[][];
  baseId: string;
  goalId: string;
};

/** Capas de la primera salida (las otras dicen la suya en `TRIPS`). */
export const MIDDLE_LAYERS = TRIPS[0]!.layers;

const pick = <T>(rng: Rng, list: T[]) => list[randInt(rng, 0, list.length - 1)]!;

/**
 * Una salida: base, capas de 2 balizas y la cima. Desde cada lugar se puede
 * ir a cualquiera de la capa siguiente. La niebla aparece desde la capa 2 y
 * en las capas de refugio una de las dos balizas es un refugio.
 */
export function generateMap(rng: Rng, trip: Trip = TRIPS[0]!, levels: Levels = NO_LEVELS): GameMap {
  const nodes: Record<string, MapNode> = {};
  const layers: string[][] = [];

  const add = (layer: number, x: number, kind: NodeKind) => {
    const id = `n${layer}-${layers[layer]?.length ?? 0}`;
    const die = kind === "niebla" ? mysteryDie(rng) : kind === "base" ? null : dieFor(kind, trip, levels);
    nodes[id] = { id, layer, x, kind, next: [], die };
    (layers[layer] ??= []).push(id);
    return id;
  };

  const baseId = add(0, 0.5, "base");
  for (let layer = 1; layer <= trip.layers; layer++) {
    const pool: StopKind[] = ["cresta", "cresta", "ciencia", ...(layer > 1 ? Array<StopKind>(trip.fog).fill("niebla") : [])];
    let kinds: StopKind[];
    if (trip.refuge.includes(layer)) kinds = [pick(rng, pool), "refugio"];
    else {
      const a = pick(rng, pool);
      kinds = [a, pick(rng, pool.filter((k) => k !== a))];
    }
    if (rng.next() < 0.5) kinds.reverse();
    kinds.forEach((kind, i) => add(layer, (i ? 0.72 : 0.28) + (rng.next() - 0.5) * 0.1, kind));
  }
  const goalId = add(trip.layers + 1, 0.5, trip.boss ? "jefe" : "objetivo");

  for (let layer = 0; layer <= trip.layers; layer++) {
    for (const id of layers[layer]!) nodes[id]!.next = [...layers[layer + 1]!];
  }
  return { nodes, layers, baseId, goalId };
}
