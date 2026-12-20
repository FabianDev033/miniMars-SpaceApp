import type { Stop } from "./stops";

/**
 * Mundo del explorador: el mismo terreno que el juego (relieve suave, crestas
 * boxwork y Mount Sharp), visto desde un dron que orbita sobre el sector.
 * El shader y el HTML de las balizas usan estas mismas cuentas.
 *
 * X a los costados, Z hacia adelante (hacia Mount Sharp), Y para arriba.
 */

export type Vec3 = [number, number, number];

/** De la posición del mapa (en %) a la del mundo. Arriba del mapa = más lejos. */
export const stopWorld = (s: Pick<Stop, "map">) => ({ x: (s.map.x / 100 - 0.5) * 1.875, z: (1 - s.map.y / 100) * 2.4 });

/** Relieve suave. Tiene que ser igual a `elevS` del shader. */
function elevS(x: number, z: number) {
  const u = x / 1.875 + 0.5;
  const v = z / 2.4;
  return (0.5 * Math.sin(u * 4.1 + v * 2.3) + 0.3 * Math.sin(u * 9.7 - v * 6.1) + 0.2 * Math.sin(v * 13 + u * 2)) * 0.075;
}

/** Mount Sharp y el borde del cráter. Igual a `big` del shader. */
function big(x: number, z: number) {
  const dm = Math.hypot(x - 20, z - 44);
  const rim = dm - 60;
  return 3.6 * Math.exp(-(dm * dm) / 100) + 0.9 * Math.exp(-(dm * dm) / 600) + 1.8 * Math.exp(-(rim * rim) / 50);
}

export const ground = (x: number, z: number) => elevS(x, z) + big(x, z);

/** Cámara orbital: mira a (tx, tz) desde `dist`, girada `yaw` e inclinada `pitch` (radianes). */
export type Orbit = { tx: number; tz: number; dist: number; yaw: number; pitch: number };

export const OVERVIEW: Orbit = { tx: 0, tz: 1.05, dist: 2.05, yaw: 0.22, pitch: 0.4 };
export const focusOn = (s: Pick<Stop, "map">, from: Orbit): Orbit => {
  const w = stopWorld(s);
  return { ...from, tx: w.x, tz: w.z, dist: 0.95, pitch: 0.42 };
};

export const PITCH_MIN = 0.22;
export const PITCH_MAX = 1.1;
export const DIST_MIN = 0.5;
export const DIST_MAX = 4.2;

/** Ancho del panel de la derecha: el centro de la vista se corre para no quedar tapado. */
export const PANEL_SPACE = 420;
export const WIDE = 820;

export type Basis = { pos: Vec3; f: Vec3; r: Vec3; u: Vec3; cx: number; cy: number; focal: number };

export function basisFor(c: Orbit, w: number, h: number): Basis {
  const ty = ground(c.tx, c.tz);
  const f: Vec3 = [Math.sin(c.yaw) * Math.cos(c.pitch), -Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)];
  const pos: Vec3 = [c.tx - f[0] * c.dist, ty - f[1] * c.dist, c.tz - f[2] * c.dist];
  const rl = Math.hypot(f[2], f[0]);
  const r: Vec3 = [f[2] / rl, 0, -f[0] / rl];
  const u: Vec3 = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const wide = w > WIDE;
  const usable = wide ? w - PANEL_SPACE : w;
  return { pos, f, r, u, cx: usable / 2, cy: wide ? h * 0.5 : h * 0.28, focal: Math.min(usable, h) * 1.05 };
}

/** De un punto del mundo a la pantalla (px CSS). `null` si queda detrás de la cámara. */
export function project(b: Basis, x: number, y: number, z: number) {
  const v = [x - b.pos[0], y - b.pos[1], z - b.pos[2]] as const;
  const depth = v[0] * b.f[0] + v[1] * b.f[1] + v[2] * b.f[2];
  if (depth < 0.05) return null;
  return {
    x: b.cx + (b.focal * (v[0] * b.r[0] + v[1] * b.r[1] + v[2] * b.r[2])) / depth,
    y: b.cy - (b.focal * (v[0] * b.u[0] + v[1] * b.u[1] + v[2] * b.u[2])) / depth,
    depth,
  };
}
