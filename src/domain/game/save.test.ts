import { describe, expect, it } from "vitest";
import { choices, moveTo, returnToBase, roll, startRun } from "./engine";
import { isResumable, parseSave, serializeRun } from "./save";

const POOL = { photoPool: { comun: ["c1"], rara: ["r1"], epica: ["e1"], legendaria: ["l1"] } };
const walked = (seed = 7) => {
  const s = startRun(seed);
  return moveTo(s, choices(s)[0]!.id);
};

describe("guardar la salida", () => {
  it("una salida recién empezada o terminada no se guarda", () => {
    expect(isResumable(startRun(1))).toBe(false);
    expect(isResumable(walked())).toBe(true);
  });

  it("ida y vuelta da el mismo estado", () => {
    const s = walked();
    expect(parseSave(serializeRun(s, 123))).toEqual({ run: s, savedAt: 123 });
  });

  it("después de recargar, la próxima tirada sale igual", () => {
    const s = walked(11);
    if (s.status !== "stop") return;
    const loaded = parseSave(serializeRun(s))!.run;
    expect(roll(loaded, POOL).roll).toEqual(roll(s, POOL).roll);
  });

  it("descarta lo roto, lo de otra versión y lo terminado", () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave("{nope")).toBeNull();
    expect(parseSave(JSON.stringify({ v: 99, run: walked() }))).toBeNull();
    expect(parseSave(JSON.stringify({ v: 1, run: { ...walked(), at: "zz" } }))).toBeNull();
    const back = returnToBase({ ...walked(), status: "map" });
    expect(parseSave(serializeRun(back))).toBeNull();
  });
});
