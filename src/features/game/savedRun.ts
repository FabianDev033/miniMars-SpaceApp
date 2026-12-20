import type { RunState } from "~/domain/game/engine";
import { isResumable, parseSave, serializeRun } from "~/domain/game/save";

/** La salida en curso, guardada en este navegador. Sin almacenamiento, no pasa nada. */
const KEY = "minimars.game.run";

export function loadRun() {
  try {
    return parseSave(window.localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Guarda la salida si está a medias; si terminó o no empezó, borra lo guardado. */
export function storeRun(run: RunState) {
  try {
    if (isResumable(run)) window.localStorage.setItem(KEY, serializeRun(run));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
}

export function clearRun() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
}
