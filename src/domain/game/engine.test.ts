import { describe, expect, it } from "vitest";
import { type RunState, bank, canBank, canRoll, choices, leaveStop, moveTo, returnCost, returnToBase, roll, startRun, summarize } from "./engine";
import { MIDDLE_LAYERS, generateMap } from "./map";
import { makeRng } from "./rng";
import { FACES, KINDS, MISSION_BONUS, TANK, mysteryDie } from "./rules";

const POOL = { comun: ["c1", "c2"], rara: ["r1"], epica: ["e1"], legendaria: ["l1"] };

/** Lleva la salida a una parada del tipo pedido (o null si el mapa no la tiene). */
function goTo(seed: number, kind: string) {
  let s = startRun(seed);
  for (let guard = 0; guard < 6; guard++) {
    const target = choices(s).find((n) => n.kind === kind);
    if (target) return moveTo(s, target.id);
    const next = choices(s)[0];
    if (!next) return null;
    s = moveTo(s, next.id);
    if (s.status === "stop") s = { ...s, status: "map", roll: null };
  }
  return null;
}

/** Fuerza una cara en la parada actual reemplazando el dado. */
const withDie = (s: RunState, face: keyof typeof FACES): RunState => ({
  ...s,
  map: { ...s.map, nodes: { ...s.map.nodes, [s.at]: { ...s.map.nodes[s.at]!, die: Array(6).fill(face) } } },
});

describe("rng", () => {
  it("con la misma semilla da la misma secuencia", () => {
    const a = makeRng(42);
    const b = makeRng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });
});

describe("generateMap", () => {
  it("arma base, 3 capas de 2 balizas distintas y la cresta grande, todo conectado", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const map = generateMap(makeRng(seed));
      expect(map.layers).toHaveLength(MIDDLE_LAYERS + 2);
      for (let l = 1; l <= MIDDLE_LAYERS; l++) {
        const [a, b] = map.layers[l]!.map((id) => map.nodes[id]!.kind);
        expect(map.layers[l]).toHaveLength(2);
        expect(a).not.toBe(b);
      }
      expect(map.layers[1]!.some((id) => map.nodes[id]!.kind === "niebla")).toBe(false);
      expect(Object.values(map.nodes).filter((n) => n.kind === "refugio").length).toBeLessThanOrEqual(1);
      expect(map.nodes[map.goalId]!.kind).toBe("objetivo");
      for (const n of Object.values(map.nodes)) {
        if (n.id !== map.goalId) expect(n.next.length).toBeGreaterThan(0);
        if (n.kind !== "base" && n.kind !== "refugio") expect(n.die).toHaveLength(6);
      }
    }
  });
});

describe("mysteryDie", () => {
  it("tiene 2 o 3 polvos, un ×2 y premios en las demás caras", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const die = mysteryDie(makeRng(seed));
      const booms = die.filter((f) => f === "boom").length;
      expect(die).toHaveLength(6);
      expect(booms).toBeGreaterThanOrEqual(2);
      expect(booms).toBeLessThanOrEqual(3);
      expect(die.filter((f) => f === "x2")).toHaveLength(1);
      expect(die.every((f) => f === "boom" || f === "x2" || FACES[f].stars >= 2)).toBe(true);
    }
  });
});

describe("salida", () => {
  it("arranca con el tanque lleno en la base", () => {
    const s = startRun(7);
    expect(s.o2).toBe(TANK);
    expect(s.status).toBe("map");
    expect(returnCost(s)).toBe(0);
    expect(choices(s)).toHaveLength(2);
  });

  it("caminar gasta una burbuja y volver cuesta un paso por baliza", () => {
    const s0 = startRun(3);
    const s1 = moveTo(s0, choices(s0)[0]!.id);
    expect(s1.o2).toBe(TANK - 1);
    expect(returnCost(s1)).toBe(1);
  });

  it("no deja ir a un lugar que no está conectado", () => {
    const s = startRun(3);
    expect(moveTo(s, s.map.goalId)).toBe(s);
  });

  it("en una parada hay que tirar antes de guardar", () => {
    const s = goTo(5, "cresta")!;
    expect(s.status).toBe("stop");
    expect(canRoll(s)).toBe(true);
    expect(canBank(s)).toBe(false);
    expect(bank(s)).toBe(s);
  });

  it("las estrellas se acumulan en la parada y van a la mochila al guardar", () => {
    let s = withDie(goTo(5, "cresta")!, "star2");
    s = roll(s);
    s = roll(s);
    expect(s.pot).toBe(4);
    s = bank(s);
    expect(s.bag).toBe(4);
    expect(s.pot).toBe(0);
    expect(s.status).toBe("map");
  });

  it("el polvo borra lo de la parada pero no la mochila", () => {
    let s = withDie(goTo(5, "cresta")!, "star3");
    s = { ...roll(s), bag: 5 };
    s = roll(withDie(s, "boom"));
    expect(s.pot).toBe(0);
    expect(s.lost).toBe(3);
    expect(s.bag).toBe(5);
    expect(canRoll(s)).toBe(false);
    expect(canBank(s)).toBe(false);
    expect(leaveStop(s).status).toBe("map");
  });

  it("el resbalón gasta una burbuja y el ×2 duplica la parada", () => {
    let s = withDie(goTo(5, "cresta")!, "oops");
    const before = s.o2;
    s = roll(s);
    expect(s.o2).toBe(before - 1);
    s = roll(withDie(s, "star3"));
    s = roll(withDie(s, "x2"));
    expect(s.pot).toBe(6);
  });

  it("la cara de foto da estrellas y una foto nueva de la rareza de la baliza", () => {
    let s = withDie(goTo(5, "cresta")!, "photo");
    s = roll(s, { photoPool: POOL, owned: ["c1"] });
    expect(s.pot).toBe(FACES.photo.stars);
    expect(s.photos).toEqual(["c2"]);
  });

  it("recuerda qué caras del dado tapado ya se vieron", () => {
    for (let seed = 1; seed < 80; seed++) {
      const s = goTo(seed, "niebla");
      if (!s) continue;
      expect(KINDS.niebla.hidden).toBe(true);
      const after = roll(s);
      expect(after.seen[s.at]).toEqual([after.roll!.index]);
      return;
    }
    throw new Error("ningún mapa tuvo niebla");
  });

  it("el refugio recarga burbujas sin pasar del tanque", () => {
    for (let seed = 1; seed < 120; seed++) {
      let s = startRun(seed);
      for (let i = 0; i < 2; i++) {
        s = moveTo(s, choices(s).find((n) => n.kind !== "refugio")!.id);
        s = { ...s, status: "map", roll: null };
      }
      s = { ...s, o2: 4 };
      const refuge = choices(s).find((n) => n.kind === "refugio");
      if (!refuge) continue;
      s = moveTo(s, refuge.id);
      expect(s.status).toBe("map");
      expect(s.o2).toBe(6);
      return;
    }
    throw new Error("ningún mapa tuvo refugio en la capa 3");
  });

  it("volver a tiempo guarda las estrellas; misión suma el bonus", () => {
    let s = goTo(5, "cresta")!;
    s = bank({ ...withDie(s, "star"), roll: { index: 0, face: "star" }, pot: 2 });
    const back = returnToBase(s);
    expect(back.status).toBe("returned");
    expect(back.o2).toBe(s.o2 - 1);
    expect(summarize(back)).toMatchObject({ kind: "volviste", stars: 2 });
    expect(summarize({ ...back, mission: true }).stars).toBe(2 + MISSION_BONUS);
  });

  it("sin aire para volver te rescatan: se pierden las estrellas, no las fotos", () => {
    let s = goTo(5, "cresta")!;
    s = bank({ ...s, roll: { index: 0, face: "star" }, pot: 3, photos: ["c1"] });
    s = { ...s, o2: 0 };
    const r = returnToBase(s);
    expect(r.status).toBe("rescued");
    expect(r.bag).toBe(0);
    expect(r.photos).toEqual(["c1"]);
    expect(summarize(r)).toEqual({ kind: "rescatado", stars: 0, medals: 0 });
  });

  it("quedarse sin burbujas con un resbalón termina en rescate", () => {
    let s = withDie(goTo(5, "cresta")!, "oops");
    s = roll({ ...s, o2: 1 });
    expect(s.status).toBe("rescued");
  });
});
