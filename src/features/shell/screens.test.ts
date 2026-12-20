import { describe, expect, it } from "vitest";
import { alertFor } from "./screens";

describe("alertFor", () => {
  it("avisa solo al salir del home hacia un camino", () => {
    expect(alertFor("home", "crater")).toBe("explore");
    expect(alertFor("home", "launch")).toBe("play");
  });

  it("no avisa en el resto de los cambios", () => {
    expect(alertFor("crater", "explorer")).toBeNull();
    expect(alertFor("launch", "game")).toBeNull();
    expect(alertFor("crater", "home")).toBeNull();
    expect(alertFor("explorer", "launch")).toBeNull();
  });
});
