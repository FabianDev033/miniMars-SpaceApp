import { describe, expect, it } from "vitest";
import { choices, moveTo, startRun } from "~/domain/game/engine";
import { mapHint } from "./hints";

describe("mapHint", () => {
  it("en la base explica cómo moverse", () => {
    expect(mapHint(startRun(7), "start").text).toMatch(/Tocá una baliza/);
  });

  it("avisa cuando la vuelta queda justa", () => {
    const run = startRun(7);
    const moved = { ...moveTo(run, choices(run)[0]!.id), status: "map" as const, o2: 2 };
    expect(mapHint(moved, "bank")).toMatchObject({ mood: "worry", text: expect.stringMatching(/justo/) });
  });

  it("si no alcanza el aire ofrece el rescate", () => {
    const run = startRun(7);
    const moved = { ...moveTo(run, choices(run)[0]!.id), status: "map" as const, o2: 0 };
    expect(mapHint(moved, "bank").text).toMatch(/rescate/);
  });
});
