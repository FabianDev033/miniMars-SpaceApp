import { describe, expect, it } from "vitest";
import { moveTo, startRun } from "~/domain/game/engine";
import { roverHint } from "./hints";

describe("roverHint", () => {
  it("en la base explica cómo moverse", () => {
    expect(roverHint(startRun(7))).toMatch(/Elegí a dónde ir/);
  });

  it("avisa cuando la vuelta deja poco margen", () => {
    const run = startRun(7);
    const first = run.map.nodes[run.at]!.next[0]!;
    const moved = { ...moveTo(run, first), status: "exploring" as const, event: null, o2: 120 };
    expect(roverHint(moved)).toMatch(/reserva/);
  });

  it("en un lugar tranquilo dice con cuánto volvés", () => {
    const run = startRun(7);
    const first = run.map.nodes[run.at]!.next[0]!;
    const moved = { ...moveTo(run, first), status: "exploring" as const, event: null };
    expect(roverHint(moved)).toMatch(/volver ahora con \d+ min/);
  });
});
