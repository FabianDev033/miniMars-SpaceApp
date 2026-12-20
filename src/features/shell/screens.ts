import type { HomePhase } from "../home/phase";

/**
 * Pantallas de la app. El planeta 3D tiene solo tres posiciones (`HomePhase`);
 * varias pantallas comparten la misma y solo cambian lo que va encima.
 */
export type Screen = "home" | "crater" | "explorer" | "launch" | "game";

export const sceneFor: Record<Screen, HomePhase> = {
  home: "home",
  crater: "explore",
  explorer: "explore",
  launch: "play",
  game: "play",
};

/**
 * A dónde vuelve `Escape` o el botón Volver. En el juego `Escape` no hace nada,
 * para no abandonar una salida sin querer (se sale con el botón MiniMars).
 */
export const parentOf: Record<Screen, Screen> = {
  home: "home",
  crater: "home",
  explorer: "home",
  launch: "home",
  game: "game",
};

/** Cuánto se oscurece el planeta detrás de cada pantalla (0 = nada). */
export const dimFor: Record<Screen, number> = {
  home: 0,
  crater: 0,
  explorer: 0.8,
  launch: 0,
  game: 0.55,
};

/** Si el planeta se mueve, la pantalla nueva espera a que llegue. */
export function enterDelay(from: Screen, to: Screen) {
  return sceneFor[from] === sceneFor[to] ? 0.2 : 1;
}

/**
 * Salir del home hacia un camino dispara una alerta y un pulso del escáner;
 * la pantalla nueva espera `ALERT_LEAD_MS` para que el pulso se vea antes del zoom.
 */
export function alertFor(from: Screen, to: Screen): "explore" | "play" | null {
  if (from !== "home") return null;
  if (to === "crater" || to === "explorer") return "explore";
  if (to === "launch") return "play";
  return null;
}

export const ALERT_LEAD_MS = 850;
/** Cuánto queda visible la alerta desde que se dispara. */
export const ALERT_HOLD_MS = 2400;
