import { type Rng, randInt } from "./rng";

export type NodeKind = "base" | "terreno" | "ciencia" | "raro" | "niebla" | "refugio" | "objetivo";

export type MapNode = {
  id: string;
  /** 0 = base, el último = objetivo. */
  layer: number;
  /** Posición horizontal de 0 a 1 (solo para dibujar). */
  x: number;
  kind: NodeKind;
  /** Minutos de caminata para llegar desde la capa anterior. */
  walk: number;
  /** Lugares a los que se puede ir desde acá. */
  next: string[];
};

export type GameMap = {
  nodes: Record<string, MapNode>;
  layers: string[][];
  baseId: string;
  goalId: string;
};

/** Capas intermedias entre la base y el objetivo. */
export const MIDDLE_LAYERS = 4;

const WALK: Record<NodeKind, [number, number]> = {
  base: [0, 0],
  terreno: [15, 23],
  ciencia: [16, 24],
  raro: [17, 25],
  niebla: [10, 15], // tienta: es más corto
  refugio: [15, 21],
  objetivo: [18, 24],
};

function pickKind(rng: Rng, layer: number, refugeUsed: boolean): NodeKind {
  const pool: NodeKind[] =
    layer === 1
      ? ["terreno", "terreno", "ciencia"]
      : ["terreno", "terreno", "ciencia", "raro", "niebla", ...(refugeUsed || layer < 2 ? [] : (["refugio"] as NodeKind[]))];
  return pool[randInt(rng, 0, pool.length - 1)]!;
}

/**
 * Arma el mapa de una salida: base abajo, objetivo arriba y 4 capas de 2 o 3
 * lugares en el medio. Desde cada lugar hay 1 a 3 caminos hacia la capa siguiente
 * y a todo lugar se puede llegar.
 */
export function generateMap(rng: Rng): GameMap {
  const nodes: Record<string, MapNode> = {};
  const layers: string[][] = [];
  let refugeUsed = false;

  const add = (layer: number, x: number, kind: NodeKind) => {
    const id = `n${layer}-${layers[layer]?.length ?? 0}`;
    const [lo, hi] = WALK[kind];
    nodes[id] = { id, layer, x, kind, walk: kind === "base" ? 0 : randInt(rng, lo, hi), next: [] };
    (layers[layer] ??= []).push(id);
    return id;
  };

  const baseId = add(0, 0.5, "base");

  for (let layer = 1; layer <= MIDDLE_LAYERS; layer++) {
    const count = randInt(rng, 2, 3);
    for (let k = 0; k < count; k++) {
      const slot = (k + 0.5) / count;
      const x = Math.min(0.92, Math.max(0.08, slot + (rng.next() - 0.5) * 0.12));
      const kind = pickKind(rng, layer, refugeUsed);
      if (kind === "refugio") refugeUsed = true;
      add(layer, x, kind);
    }
  }

  const goalId = add(MIDDLE_LAYERS + 1, 0.5, "objetivo");

  // Caminos: cada lugar conecta con los 2 más cercanos de la capa siguiente.
  for (let layer = 0; layer <= MIDDLE_LAYERS; layer++) {
    const here = layers[layer]!;
    const ahead = layers[layer + 1]!;
    for (const id of here) {
      const from = nodes[id]!;
      const sorted = [...ahead].sort((a, b) => Math.abs(nodes[a]!.x - from.x) - Math.abs(nodes[b]!.x - from.x));
      from.next = layer === 0 ? [...ahead] : sorted.slice(0, Math.min(2, sorted.length));
    }
    // Que ningún lugar de la capa siguiente quede sin camino de llegada.
    for (const target of ahead) {
      const reached = here.some((id) => nodes[id]!.next.includes(target));
      if (!reached) {
        const nearest = [...here].sort(
          (a, b) => Math.abs(nodes[a]!.x - nodes[target]!.x) - Math.abs(nodes[b]!.x - nodes[target]!.x),
        )[0]!;
        nodes[nearest]!.next.push(target);
      }
    }
    for (const id of here) {
      nodes[id]!.next.sort((a, b) => nodes[a]!.x - nodes[b]!.x);
    }
  }

  return { nodes, layers, baseId, goalId };
}
