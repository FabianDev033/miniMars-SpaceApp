/**
 * Azar con semilla (mulberry32). El estado es un número, así una partida se
 * puede guardar, repetir y testear tirada por tirada.
 */
export type Rng = {
  next: () => number;
  /** Estado actual, para guardarlo en la partida. */
  state: () => number;
};

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    state: () => a,
  };
}

/** Entero en [min, max], ambos incluidos. */
export function randInt(rng: Rng, min: number, max: number) {
  return min + Math.floor(rng.next() * (max - min + 1));
}

export function rollDie(rng: Rng) {
  return randInt(rng, 1, 6);
}

/** Probabilidad de que 2d6 + bonus llegue a `target` o más. */
export function chanceAtLeast(target: number, bonus: number) {
  let hits = 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) if (a + b + bonus >= target) hits++;
  }
  return hits / 36;
}
