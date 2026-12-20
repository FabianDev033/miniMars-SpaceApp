"use client";

import { type RefObject, useEffect, useRef } from "react";
import { type Levels, UPGRADES } from "~/domain/game/progress";
import { RETRO_PIXEL } from "../../home/scene/retro";
import { hangarFragment, hangarVertex } from "./hangarShader";

type Vec3 = [number, number, number];
type Cam = { ro: Vec3; ta: Vec3; sh: number };

/** 0 = vista general, 1 = traje, 2 = rover. */
export type Focus = 0 | 1 | 2;

export const CAMS: Cam[] = [
  { ro: [0, 1.55, -5.4], ta: [0, 0.42, 0.3], sh: 0 },
  { ro: [-0.4, 1.25, -3.4], ta: [-0.78, 0.7, 0.05], sh: 1 },
  { ro: [0.3, 1.3, -3.3], ta: [0.82, 0.45, 0.3], sh: 1 },
];
/** Donde van las etiquetas de cada modelo (arriba de la cabeza). */
export const TAGS: Vec3[] = [
  [-0.78, 1.62, 0.05],
  [0.82, 1.32, 0.3],
];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Corrimiento del centro a la izquierda cuando el panel de mejoras está abierto. */
export const shiftPx = (w: number) => (w > 900 ? 190 : 0);

/** Proyecta un punto 3D a la pantalla, con la misma cámara del shader. */
export function project(cam: Cam, p: Vec3, w: number, h: number) {
  const fw = nrm(sub(cam.ta, cam.ro));
  const rt = nrm(cross([0, 1, 0], fw));
  const up = cross(fw, rt);
  const d = sub(p, cam.ro);
  const z = dot(d, fw);
  return { x: w / 2 + (dot(d, rt) / z) * 1.9 * h - cam.sh * shiftPx(w), y: h / 2 - (dot(d, up) / z) * 1.9 * h };
}

type Opts = {
  canvas: RefObject<HTMLCanvasElement | null>;
  levels: Levels;
  focus: Focus;
  /** Mejora resaltada (índice en UPGRADES) o -1. */
  hi: number;
  /** Sube al comprar: hace un destello en la pieza. */
  flash: number;
  animate: boolean;
  /** Cada cuadro, con la cámara actual (para ubicar las etiquetas). */
  onFrame?: (cam: Cam) => void;
};

/** Dibuja el hangar en un canvas WebGL2 propio. Devuelve false si no hay WebGL2. */
export function useHangarGl({ canvas, levels, focus, hi, flash, animate, onFrame }: Opts) {
  const live = useRef({ levels, focus, hi, flash, onFrame });
  live.current = { levels, focus, hi, flash, onFrame };

  useEffect(() => {
    const cv = canvas.current;
    const gl = cv?.getContext("webgl2", { antialias: false });
    if (!cv || !gl) return;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, hangarVertex));
    gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, hangarFragment));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(["uRes", "uTime", "uLv", "uHi", "uShift", "uFlash", "uRo", "uTa"].map((n) => [n, gl.getUniformLocation(pr, n)]));

    let cam: Cam = { ...CAMS[0]!, ro: [...CAMS[0]!.ro], ta: [...CAMS[0]!.ta] };
    let glow = 0;
    let lastFlash = live.current.flash;
    let raf = 0;
    const size = () => {
      cv.width = Math.ceil(cv.clientWidth / RETRO_PIXEL);
      cv.height = Math.ceil(cv.clientHeight / RETRO_PIXEL);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    const draw = (now: number) => {
      const L = live.current;
      if (L.flash !== lastFlash) {
        lastFlash = L.flash;
        glow = 0.8;
      }
      glow *= 0.9;
      const T = CAMS[L.focus]!;
      const e = animate ? 0.075 : 1;
      cam = { ro: lerp(cam.ro, T.ro, e), ta: lerp(cam.ta, T.ta, e), sh: cam.sh + (T.sh - cam.sh) * e };
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(U.uRes!, cv.width, cv.height);
      gl.uniform1f(U.uTime!, animate ? now / 1000 : 3);
      gl.uniform1fv(U.uLv!, UPGRADES.map((u) => L.levels[u.id]));
      gl.uniform1f(U.uHi!, L.hi);
      gl.uniform1f(U.uShift!, (cam.sh * shiftPx(cv.clientWidth)) / Math.max(1, cv.clientHeight));
      gl.uniform1f(U.uFlash!, glow);
      gl.uniform3f(U.uRo!, ...cam.ro);
      gl.uniform3f(U.uTa!, ...cam.ta);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      L.onFrame?.(cam);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      gl.deleteProgram(pr);
      gl.deleteBuffer(buf);
    };
  }, [canvas, animate]);
}
