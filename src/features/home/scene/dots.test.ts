import { describe, expect, it } from "vitest";
import { GALE, latLonToVector } from "~/domain/geo";
import { fibonacciCap, fibonacciSphere } from "./marsShader";

const len = (a: Float32Array, i: number) => Math.hypot(a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!);

describe("fibonacciSphere", () => {
  it("pone todos los puntos sobre la esfera unidad", () => {
    const pts = fibonacciSphere(500);
    for (let i = 0; i < 500; i++) expect(len(pts, i)).toBeCloseTo(1, 5);
  });
});

describe("fibonacciCap", () => {
  it("deja todos los puntos dentro del casquete alrededor de Gale", () => {
    const center = latLonToVector(GALE.latDeg, GALE.lonDeg);
    const cap = 0.5;
    const pts = fibonacciCap(800, center, cap);
    for (let i = 0; i < 800; i++) {
      const dot = pts[i * 3]! * center[0] + pts[i * 3 + 1]! * center[1] + pts[i * 3 + 2]! * center[2];
      expect(len(pts, i)).toBeCloseTo(1, 5);
      // el ruido puede correr un punto apenas más allá del borde
      expect(Math.acos(Math.min(1, dot))).toBeLessThanOrEqual(cap + 0.05);
    }
  });
});
