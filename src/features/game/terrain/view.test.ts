import { describe, expect, it } from "vitest";
import { CAM_HEIGHT, cameraFor, elevation, makeView, nodeWorld, project } from "./view";

describe("cámara del terreno", () => {
  const view = makeView(1440, 900);

  it("el jugador queda en el tercio de abajo, apoyado en el suelo", () => {
    const here = nodeWorld({ x: 0.5, layer: 2 });
    const p = project(view, here, cameraFor(here.d));
    expect(p.x).toBeCloseTo(view.cx);
    expect(p.y).toBeGreaterThan(view.h * 0.6);
    expect(p.y).toBeLessThan(view.h * 0.85);
  });

  it("lo que está más lejos se ve más arriba y más cerca del centro", () => {
    const cam = cameraFor(0);
    const near = project(view, nodeWorld({ x: 0.9, layer: 1 }), cam);
    const far = project(view, nodeWorld({ x: 0.9, layer: 4 }), cam);
    expect(far.y).toBeLessThan(near.y);
    expect(far.x - view.cx).toBeLessThan(near.x - view.cx);
    expect(far.y).toBeGreaterThan(view.hz);
  });

  it("el relieve es chico al lado de la altura del casco", () => {
    for (let x = -1; x <= 1; x += 0.25) for (let d = 0; d < 4; d += 0.5) expect(Math.abs(elevation(x, d))).toBeLessThan(CAM_HEIGHT / 5);
  });
});
