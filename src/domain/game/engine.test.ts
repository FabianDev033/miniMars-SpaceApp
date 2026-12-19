import { describe, expect, it } from "vitest";
import { acknowledge, choices, moveTo, resolve, returnCost, returnToBase, startRun, summarize } from "./engine";
import { MIDDLE_LAYERS, generateMap } from "./map";
import { chanceAtLeast, makeRng } from "./rng";
import { RESERVE_MIN, TANK_MIN } from "./rules";

describe("rng", () => {
  it("con la misma semilla da la misma secuencia", () => {
    const a = makeRng(42);
    const b = makeRng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });

  it("calcula bien la probabilidad de 2d6", () => {
    expect(chanceAtLeast(2, 0)).toBe(1);
    expect(chanceAtLeast(12, 0)).toBeCloseTo(1 / 36);
    expect(chanceAtLeast(7, 0)).toBeCloseTo(21 / 36);
    expect(chanceAtLeast(8, 1)).toBeCloseTo(21 / 36);
  });
});

describe("generateMap", () => {
  it("arma base, capas intermedias de 2 o 3 y objetivo, todo conectado", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const map = generateMap(makeRng(seed));
      expect(map.layers).toHaveLength(MIDDLE_LAYERS + 2);
      for (let l = 1; l <= MIDDLE_LAYERS; l++) {
        expect(map.layers[l]!.length).toBeGreaterThanOrEqual(2);
        expect(map.layers[l]!.length).toBeLessThanOrEqual(3);
      }
      // Todo lugar tiene salida (menos el objetivo) y llegada (menos la base).
      for (const node of Object.values(map.nodes)) {
        if (node.kind !== "objetivo") expect(node.next.length).toBeGreaterThan(0);
        if (node.kind !== "base") {
          const reached = Object.values(map.nodes).some((n) => n.next.includes(node.id));
          expect(reached).toBe(true);
        }
      }
      const refuges = Object.values(map.nodes).filter((n) => n.kind === "refugio");
      expect(refuges.length).toBeLessThanOrEqual(1);
    }
  });
});

/** Juega eligiendo siempre la primera opción y el primer camino. */
function playFirst(seed: number) {
  let s = startRun(seed);
  let guard = 0;
  while (s.status === "exploring" || s.status === "event") {
    if (guard++ > 50) throw new Error("no termina");
    if (s.status === "event") {
      s = resolve(s, s.event!.options[0]!.id);
      if (s.status === "event") s = acknowledge(s);
      continue;
    }
    const next = choices(s);
    s = next.length > 0 ? moveTo(s, next[0]!.id) : returnToBase(s);
  }
  return s;
}

describe("una salida", () => {
  it("arranca en la base con el tanque lleno", () => {
    const s = startRun(7);
    expect(s.at).toBe(s.map.baseId);
    expect(s.o2).toBe(TANK_MIN);
    expect(returnCost(s)).toBe(0);
    expect(choices(s).length).toBeGreaterThanOrEqual(2);
  });

  it("caminar gasta oxígeno y aumenta lo que cuesta volver", () => {
    const s0 = startRun(7);
    const target = choices(s0)[0]!;
    const s1 = moveTo(s0, target.id);
    expect(s1.o2).toBe(TANK_MIN - target.walk);
    expect(returnCost(s1)).toBeGreaterThan(0);
    expect(s1.status).toBe("event");
  });

  it("no deja moverse a un lugar que no está conectado", () => {
    const s0 = startRun(7);
    expect(moveTo(s0, s0.map.goalId)).toBe(s0);
  });

  it("es determinista: misma semilla, mismo final", () => {
    expect(playFirst(123)).toEqual(playFirst(123));
  });

  it("siempre termina, volviendo o rescatado", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const end = playFirst(seed);
      expect(["returned", "rescued"]).toContain(end.status);
      expect(end.o2).toBeGreaterThanOrEqual(0);
    }
  });

  it("si te rescatan perdés las muestras", () => {
    let s = startRun(3);
    s = { ...s, o2: 5 };
    const target = choices(s).find((n) => n.walk >= 5)!;
    const end = moveTo({ ...s, samples: 4 }, target.id);
    expect(end.status).toBe("rescued");
    expect(end.samples).toBe(0);
    expect(summarize(end).kind).toBe("rescatado");
  });

  it("volver con reserva y objetivo es misión cumplida", () => {
    const s = { ...startRun(9), status: "returned" as const, objective: true, o2: RESERVE_MIN + 10 };
    expect(summarize(s).kind).toBe("cumplida");
    expect(summarize({ ...s, o2: RESERVE_MIN - 1 }).kind).toBe("justo");
  });
});
