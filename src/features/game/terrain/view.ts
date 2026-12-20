import type { MapNode } from "~/domain/game/map";
import { getRelief, reliefNear } from "./relief";

/**
 * Cámara del terreno. La misma cuenta la hacen el shader (para dibujar el
 * suelo) y el HTML (para apoyar balizas y caminos encima), así quedan pegados.
 *
 * Mundo: X a los costados, D hacia adelante, Y para arriba. Cámara estenopeica
 * mirando al horizonte, a la altura del casco, siempre en X = 0.
 */

/** Altura del casco sobre el suelo (unidades del mundo). */
export const CAM_HEIGHT = 0.65;
/** Ancho del mapa del motor (x de 0 a 1) en unidades del mundo. */
export const MAP_WIDTH = 2.8;
/** Profundidad entre una capa del mapa y la siguiente. */
export const LAYER_DEPTH = 1.0;
/** La cámara va un poco detrás del jugador para verlo parado en el suelo. */
export const CAM_TRAIL = 1.3;
/** Amplitud del relieve suave (el resto del detalle es solo visual). */
export const RELIEF = 0.075;
/** Escala del relieve suave (fija, aparte del tamaño del mapa). Igual que `uvOf` del shader. */
const ELEV_W = 1.875;
const ELEV_D = 2.4;

/** Proporciones sobre la pantalla: horizonte, punto de fuga y foco. */
export type View = { w: number; h: number; cx: number; hz: number; f: number };

export function makeView(w: number, h: number): View {
  return { w, h, cx: w * 0.42, hz: h * 0.28, f: h * 0.89 };
}

export type WorldPoint = { x: number; d: number };

export function nodeWorld(node: Pick<MapNode, "x" | "layer">): WorldPoint {
  return { x: (node.x - 0.5) * MAP_WIDTH, d: node.layer * LAYER_DEPTH };
}

/** Ondulación procedural. Tiene que ser igual a `elevS` del shader. */
function waves(x: number, d: number) {
  const u = x / ELEV_W + 0.5;
  const v = d / ELEV_D;
  return (0.5 * Math.sin(u * 4.1 + v * 2.3) + 0.3 * Math.sin(u * 9.7 - v * 6.1) + 0.2 * Math.sin(v * 13 + u * 2)) * RELIEF;
}

/** Cuánto de la ondulación procedural queda encima del relieve real (igual que `ground` del shader). */
export const WAVES_ON_REAL = 0.3;

/** Altura del suelo donde se apoyan balizas y caminos: el relieve real de HiRISE si ya llegó. */
export function elevation(x: number, d: number) {
  const r = getRelief();
  return r ? reliefNear(r, x, d) + WAVES_ON_REAL * waves(x, d) : waves(x, d);
}

export type ScreenPoint = { x: number; y: number; depth: number };

/** De un punto del suelo a la pantalla. `camD` es la profundidad de la cámara. */
export function project(view: View, p: WorldPoint, camD: number, lift = 0): ScreenPoint {
  const depth = Math.max(0.05, p.d - camD);
  const y = elevation(p.x, p.d) + lift;
  return {
    x: view.cx + (view.f * p.x) / depth,
    y: view.hz + (view.f * (CAM_HEIGHT - y)) / depth,
    depth,
  };
}

/** Profundidad de la cámara para un jugador parado en `d`. */
export const cameraFor = (d: number) => d - CAM_TRAIL;

/** Escala de las balizas según la distancia (1 = al lado de la cámara). */
export const beaconScale = (depth: number) => Math.max(0.42, Math.min(1.4, 1.43 / depth));

/** Un camino entre dos lugares, como polilínea que sigue el relieve. */
export function pathD(view: View, a: WorldPoint, b: WorldPoint, camD: number, until = 1, steps = 12) {
  let out = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * until;
    const p = project(view, { x: a.x + (b.x - a.x) * t, d: a.d + (b.d - a.d) * t }, camD);
    out += `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return out;
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
