import { type Rng, randInt } from "./rng";
import { type Face, type StopKind, KINDS, mysteryDie } from "./rules";

export type NodeKind = "base" | StopKind;

export type MapNode = {
  id: string;
  /** 0 = base, el último = cresta grande. */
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

/** Capas de 2 balizas entre la base y la cresta grande. */
export const MIDDLE_LAYERS = 3;

const pick = <T>(rng: Rng, list: T[]) => list[randInt(rng, 0, list.length - 1)]!;

/**
 * Una salida corta: base, 3 capas de 2 balizas distintas y la cresta grande.
 * Desde cada lugar se puede ir a cualquiera de la capa siguiente. La niebla
 * aparece desde la capa 2 y hay a lo sumo un refugio.
 */
export function generateMap(rng: Rng): GameMap {
  const nodes: Record<string, MapNode> = {};
  const layers: string[][] = [];
  let refuge = false;

  const add = (layer: number, x: number, kind: NodeKind) => {
    const id = `n${layer}-${layers[layer]?.length ?? 0}`;
    const die = kind === "niebla" ? mysteryDie(rng) : kind === "base" ? null : KINDS[kind].die;
    nodes[id] = { id, layer, x, kind, next: [], die };
    (layers[layer] ??= []).push(id);
    return id;
  };

  const baseId = add(0, 0.5, "base");
  for (let layer = 1; layer <= MIDDLE_LAYERS; layer++) {
    let pool: StopKind[] = layer === 1 ? ["cresta", "ciencia"] : ["cresta", "ciencia", "niebla", "niebla", ...(refuge ? [] : (["refugio"] as StopKind[]))];
    const a = pick(rng, pool);
    pool = pool.filter((k) => k !== a);
    const b = pick(rng, pool);
    if (a === "refugio" || b === "refugio") refuge = true;
    [a, b].forEach((kind, i) => add(layer, (i ? 0.72 : 0.28) + (rng.next() - 0.5) * 0.1, kind));
  }
  const goalId = add(MIDDLE_LAYERS + 1, 0.5, "objetivo");

  for (let layer = 0; layer <= MIDDLE_LAYERS; layer++) {
    for (const id of layers[layer]!) nodes[id]!.next = [...layers[layer + 1]!];
  }
  return { nodes, layers, baseId, goalId };
}
