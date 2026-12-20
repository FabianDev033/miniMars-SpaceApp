import { useSyncExternalStore } from "react";

/**
 * Relieve real de la zona boxwork: DTM de HiRISE (los mismos 4 que usa Explorar, a 10 m) recortado
 * alrededor del sol ~4640 de Curiosity y girado para que el fondo mire a Mount Sharp.
 * 1 unidad del mundo = 60 m. Lo arma prototipos/terreno/relieve-make.py.
 *
 * public/juego/relieve.bin: Int16 LE, por celda [cerca, lejos].
 * - cerca: relieve sin la pendiente regional (σ 250 m), aplastado ×0,35, en unidades ×1e4.
 * - lejos: relieve con más escala (σ 1,5 km), ×1, en unidades ×1e3. Solo se usa a lo lejos.
 */
export const RELIEF_BOX = { x0: -25, d0: -6, step: 0.25, w: 201, h: 265 };

export type Relief = { near: Float32Array; far: Float32Array };

let relief: Relief | null = null;
let loading: Promise<Relief | null> | null = null;
const subs = new Set<() => void>();

export function loadRelief() {
  if (loading || typeof window === "undefined") return loading;
  loading = fetch("/juego/relieve.bin")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((buf) => {
      const raw = new Int16Array(buf);
      const n = RELIEF_BOX.w * RELIEF_BOX.h;
      const near = new Float32Array(n);
      const far = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        near[i] = raw[2 * i]! / 1e4;
        far[i] = raw[2 * i + 1]! / 1e3;
      }
      relief = { near, far };
      subs.forEach((f) => f());
      return relief;
    })
    .catch((e: unknown) => {
      console.warn("MiniMars: no se pudo cargar el relieve real", e);
      return null;
    });
  return loading;
}

export const getRelief = () => relief;

/** Re-renderiza cuando llega el relieve (para que las balizas se apoyen en el suelo nuevo). */
export function useRelief() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      void loadRelief();
      return () => subs.delete(f);
    },
    () => relief,
    () => null,
  );
}

/** Relieve cercano en (x, d), con interpolación bilineal igual a la del shader. Afuera: 0. */
export function reliefNear(r: Relief, x: number, d: number) {
  const { x0, d0, step, w, h } = RELIEF_BOX;
  const u = (x - x0) / step;
  const v = (d - d0) / step;
  const i = Math.floor(u);
  const j = Math.floor(v);
  if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return 0;
  const fx = u - i;
  const fy = v - j;
  const a = r.near[j * w + i]!;
  const b = r.near[j * w + i + 1]!;
  const c = r.near[(j + 1) * w + i]!;
  const e = r.near[(j + 1) * w + i + 1]!;
  return (a + (b - a) * fx) * (1 - fy) + (c + (e - c) * fx) * fy;
}
