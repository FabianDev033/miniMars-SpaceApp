/**
 * Pulso de alerta del escáner. Lo dispara el shell al ir a Explorar o Jugar y lo
 * lee la escena en cada frame (por eso es un ref mutable y no estado de React).
 */
export type ScanPulse = {
  /** `performance.now()` del disparo; negativo = sin pulso. */
  start: number;
  kind: "explore" | "play";
};

/** Duración del pulso en milisegundos. */
export const PULSE_MS = 1400;

/** Progreso 0..1 del pulso, o -1 si no hay uno en curso. */
export function pulseProgress(pulse: ScanPulse | undefined, now: number) {
  if (!pulse || pulse.start < 0) return -1;
  const p = (now - pulse.start) / PULSE_MS;
  return p >= 0 && p < 1 ? p : -1;
}
