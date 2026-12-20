/**
 * Hora del día de cada salida. Se sortea con la semilla de la salida, así al
 * retomarla vuelve con la misma luz. Cada horario cambia el sol (dirección y
 * color), la luz ambiente, el cielo, el halo del sol, el polvo del aire, las
 * estrellas y la neblina baja de la mañana.
 */

type V3 = [number, number, number];

export type Daytime = {
  id: "manana" | "mediodia" | "tarde" | "atardecer";
  name: string;
  clock: string;
  /** Hacia dónde está el sol (X costado, Y arriba, Z adelante). */
  sun: V3;
  sunCol: V3;
  amb: V3;
  /** Cielo cerca del horizonte (arriba siempre es el negro del espacio). */
  skyLo: V3;
  glow: V3;
  glowK: number;
  haze: V3;
  fogK: number;
  stars: number;
  mist: number;
};

export const DAYTIMES: Daytime[] = [
  { id: "manana", name: "Mañana", clock: "07:40", sun: [-0.75, 0.14, 0.65], sunCol: [1.15, 1.02, 1.0], amb: [0.1, 0.1, 0.14], skyLo: [0.4, 0.31, 0.38], glow: [0.7, 0.62, 0.74], glowK: 0.45, haze: [0.38, 0.33, 0.4], fogK: 0.034, stars: 0.25, mist: 1 },
  { id: "mediodia", name: "Mediodía", clock: "12:30", sun: [-0.25, 0.92, 0.3], sunCol: [1.0, 0.9, 0.78], amb: [0.1, 0.075, 0.065], skyLo: [0.4, 0.24, 0.18], glow: [0, 0, 0], glowK: 0, haze: [0.38, 0.23, 0.18], fogK: 0.026, stars: 0, mist: 0 },
  { id: "tarde", name: "Tarde", clock: "16:10", sun: [0.75, 0.2, 0.62], sunCol: [1.1, 0.66, 0.4], amb: [0.075, 0.05, 0.045], skyLo: [0.36, 0.19, 0.14], glow: [0.6, 0.36, 0.22], glowK: 0.4, haze: [0.33, 0.18, 0.14], fogK: 0.028, stars: 0.1, mist: 0 },
  { id: "atardecer", name: "Atardecer", clock: "18:20", sun: [0.55, 0.06, 0.85], sunCol: [0.72, 0.76, 0.98], amb: [0.06, 0.06, 0.09], skyLo: [0.16, 0.13, 0.2], glow: [0.4, 0.58, 0.92], glowK: 0.8, haze: [0.17, 0.15, 0.23], fogK: 0.032, stars: 1, mist: 0.4 },
];

const mix = (seed: number, k: number) => {
  let h = (seed ^ k) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
};

export const daytimeFor = (seed: number): Daytime => DAYTIMES[mix(seed, 0x9e37) % DAYTIMES.length]!;

/** Número de sol (día marciano) de la salida, solo para el HUD. */
export const solFor = (seed: number) => 4790 + (mix(seed, 0x51) % 80);

/** Remolinos de polvo a lo lejos: más o menos 1 de cada 3 salidas. */
export const devilsFor = (seed: number) => mix(seed, 0xd3) % 3 === 0;
