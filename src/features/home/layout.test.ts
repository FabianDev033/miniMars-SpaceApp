import { describe, expect, it } from "vitest";
import { computePlanetLayout, homeRadius } from "./layout";

const desktop = { width: 14.4, height: 9 }; // 1440 × 900 px con zoom 100
const phone = { width: 3.9, height: 8.44 }; // 390 × 844 px

describe("home", () => {
  it("en escritorio, Marte ocupa la mitad derecha", () => {
    const { position, radius } = computePlanetLayout("home", desktop);
    const leftEdge = position[0] - radius + desktop.width / 2; // en unidades desde el borde izquierdo
    expect(leftEdge / desktop.width).toBeGreaterThan(0.45);
    expect(leftEdge / desktop.width).toBeLessThan(0.55);
    expect(radius * 2).toBeLessThan(desktop.height); // entra entero en la pantalla
    expect(position[0] + radius).toBeLessThan(desktop.width / 2); // sin cortarse a la derecha
  });

  it("en el celu, Marte va arriba y centrado", () => {
    const { position, radius } = computePlanetLayout("home", phone);
    expect(position[0]).toBe(0);
    expect(position[1]).toBeGreaterThan(0);
    expect(position[1] + radius).toBeLessThanOrEqual(phone.height / 2 + 0.01); // no se corta arriba
  });
});

describe("explore", () => {
  it("agranda Marte tres veces y lo centra", () => {
    const { position, radius } = computePlanetLayout("explore", desktop);
    expect(position).toEqual([0, 0, 0]);
    expect(radius).toBeCloseTo(homeRadius(desktop) * 3);
  });
});

describe("play", () => {
  it("deja el horizonte en el tercio inferior", () => {
    const { position, radius } = computePlanetLayout("play", desktop);
    const horizon = position[1] + radius;
    expect(horizon / desktop.height).toBeLessThan(-0.15);
    expect(horizon / desktop.height).toBeGreaterThan(-0.3);
  });
});
