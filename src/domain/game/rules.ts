import { type Rng, randInt } from "./rng";

/**
 * Reglas de una salida. Todo se cuenta en cosas que se ven: burbujas de
 * oxígeno, estrellas y caras de un solo dado.
 */

/** Burbujas de oxígeno al salir. Caminar a una baliza gasta 1 y volver gasta 1 por paso dado. */
export const TANK = 10;
/** Burbujas que recarga un refugio. */
export const REFUGE_REFILL = 3;
/** Estrellas extra por llegar a la cresta grande y volver (cada salida tiene el suyo, ver `TRIPS`). */
export const MISSION_BONUS = 3;
/** Estrellas que hay que juntar en una sola parada para vencer a la tormenta. */
export const BOSS_TARGET = 8;
/** Estrellas para cada una de las 3 medallas del final. */
export const MEDALS = [4, 8, 12] as const;

export type Tier = "malo" | "comun" | "raro" | "epico" | "legendario";

export const TIERS: Record<Tier, { name: string; color: string }> = {
  malo: { name: "Malo", color: "#EE7681" },
  comun: { name: "Común", color: "#C3C8D9" },
  raro: { name: "Raro", color: "#74B3F2" },
  epico: { name: "Épico", color: "#C18CF7" },
  legendario: { name: "Legendario", color: "#F6C453" },
};

export type Face = "boom" | "oops" | "star" | "star2" | "star3" | "x2" | "photo";

export const FACES: Record<Face, { name: string; tier: Tier; stars: number; what: string }> = {
  boom: { name: "¡Polvo!", tier: "malo", stars: 0, what: "perdés lo que juntaste en esta parada" },
  oops: { name: "Resbalón", tier: "malo", stars: 0, what: "gastás 1 burbuja de O₂" },
  star: { name: "+1", tier: "comun", stars: 1, what: "1 estrella" },
  star2: { name: "+2", tier: "raro", stars: 2, what: "2 estrellas" },
  star3: { name: "+3", tier: "epico", stars: 3, what: "3 estrellas" },
  x2: { name: "×2", tier: "legendario", stars: 0, what: "duplica lo que juntaste en esta parada" },
  photo: { name: "Foto", tier: "legendario", stars: 2, what: "2 estrellas y una foto real para el álbum" },
};

export const faceColor = (f: Face) => TIERS[FACES[f].tier].color;

export type PhotoRarity = "comun" | "rara" | "epica" | "legendaria";

export type StopKind = "cresta" | "ciencia" | "niebla" | "refugio" | "objetivo" | "jefe";

export const isGoal = (k: string) => k === "objetivo" || k === "jefe";

export type KindDef = {
  name: string;
  sub: string;
  /** Las 6 caras del dado. La niebla arma el suyo al azar (ver `mysteryDie`). */
  die: Face[] | null;
  /** Dado tapado: las caras se ven recién cuando salen. */
  hidden?: boolean;
  /** Rareza de la foto que da la cara de cámara. */
  photo?: PhotoRarity;
  arrive: string;
};

export const KINDS: Record<StopKind, KindDef> = {
  cresta: {
    name: "Cresta",
    sub: "Dado equilibrado: un poco de todo.",
    die: ["boom", "oops", "star", "star", "star2", "photo"],
    photo: "comun",
    arrive: "Cresta de boxwork. Tocá el dado.",
  },
  ciencia: {
    name: "Ciencia",
    sub: "Sin polvo, pero cada resbalón te cuesta aire.",
    die: ["oops", "oops", "star", "star", "star2", "star3"],
    arrive: "Zona de ciencia. Acá no hay polvo, pero el piso resbala.",
  },
  niebla: {
    name: "Niebla",
    sub: "Dado misterioso. Nadie sabe qué caras tiene hasta que caen.",
    die: null,
    hidden: true,
    photo: "rara",
    arrive: "Niebla. No tengo datos de acá y el dado está tapado. ¿Te animás?",
  },
  refugio: {
    name: "Refugio",
    sub: `Recargás ${REFUGE_REFILL} burbujas.`,
    die: null,
    arrive: "",
  },
  objetivo: {
    name: "Cresta grande",
    sub: "El mejor dado. Y misión cumplida.",
    die: ["boom", "star2", "star3", "star3", "photo", "photo"],
    photo: "legendaria",
    arrive: "¡Llegamos a la cresta grande! El dado más lindo de la salida.",
  },
  jefe: {
    name: "La tormenta",
    sub: `Juntá ${BOSS_TARGET} en esta parada para vencerla. Cada polvo te saca lo de acá y 1 burbuja.`,
    die: ["boom", "boom", "star2", "star3", "star3", "x2"],
    photo: "legendaria",
    arrive: `La tormenta de la cima. Juntá ${BOSS_TARGET} acá y es nuestra. Cada polvo cuesta 1 burbuja.`,
  },
};

/** Dado de la niebla: 2 o 3 caras de polvo, un ×2 y el resto premios grandes, mezclados. */
export function mysteryDie(rng: Rng): Face[] {
  const booms = randInt(rng, 2, 3);
  const prizes: Face[] = ["star2", "star3", "star3", "photo"];
  const faces: Face[] = [
    ...Array<Face>(booms).fill("boom"),
    "x2",
    ...Array.from({ length: 5 - booms }, () => prizes[randInt(rng, 0, prizes.length - 1)]!),
  ];
  for (let i = faces.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [faces[i], faces[j]] = [faces[j]!, faces[i]!];
  }
  return faces;
}
