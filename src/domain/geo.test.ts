import { describe, expect, it } from "vitest";
import { GALE, faceRotation, latLonToVector, nearestAngle, rotateYX } from "./geo";

describe("latLonToVector", () => {
  it("pone lat 0, lon 0 mirando a +Z", () => {
    const [x, y, z] = latLonToVector(0, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
  });

  it("pone el polo norte en +Y", () => {
    const [, y] = latLonToVector(90, 0);
    expect(y).toBeCloseTo(1);
  });

  it("devuelve puntos sobre la esfera", () => {
    const [x, y, z] = latLonToVector(GALE.latDeg, GALE.lonDeg, 2);
    expect(Math.hypot(x, y, z)).toBeCloseTo(2);
  });
});

describe("faceRotation", () => {
  it("deja Gale de frente a la cámara", () => {
    const rot = faceRotation(GALE.latDeg, GALE.lonDeg);
    const [x, y, z] = rotateYX(latLonToVector(GALE.latDeg, GALE.lonDeg), rot.y, rot.x);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
  });
});

describe("nearestAngle", () => {
  it("elige el giro corto", () => {
    expect(nearestAngle(0, 0.5)).toBeCloseTo(0.5);
    expect(nearestAngle(10 * Math.PI, 0.5)).toBeCloseTo(10 * Math.PI + 0.5);
    expect(nearestAngle(0, 2 * Math.PI - 0.1)).toBeCloseTo(-0.1);
  });
});
