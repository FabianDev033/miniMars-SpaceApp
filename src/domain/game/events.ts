import type { NodeKind } from "./map";
import { type Rng, randInt } from "./rng";

/** Qué cambia un resultado. Los minutos negativos son oxígeno que se pierde. */
export type Effect = {
  o2?: number;
  samples?: number;
  photo?: "comun" | "rara" | "epica";
  streak?: number;
  /** Minutos que se ahorran en la vuelta (atajo encontrado). */
  shortcut?: number;
  objective?: boolean;
};

export type Tier = "desastre" | "molesto" | "calma" | "bueno" | "muyBueno" | "epico";

export type Outcome = {
  tier: Tier;
  title: string;
  text: string;
  effect: Effect;
  /** Lo que comenta el rover. */
  rover: string;
};

/** Tabla de tirada: se usa la primera fila con total >= min. Ordenada de mayor a menor. */
export type RollTable = { min: number; outcome: Outcome }[];

export type EventOption = {
  id: string;
  label: string;
  detail: string;
  /** Minutos de oxígeno que cuesta elegirla. */
  cost: number;
  roll?: {
    table: RollTable;
    bonus?: number;
    /** Desde qué total el resultado es bueno (para mostrar la probabilidad). */
    good: number;
  };
  /** Resultado fijo, sin tirada. */
  outcome?: Outcome;
};

export type EventDef = {
  kind: NodeKind;
  title: string;
  text: string;
  options: EventOption[];
};

export const isBadTier = (t: Tier) => t === "desastre" || t === "molesto";

/* ---------- Tablas ---------- */

const TERRAIN: RollTable = [
  { min: 12, outcome: { tier: "epico", title: "Vista de todo el valle", text: "Desde la cresta se ve Mount Sharp entero. Foto épica para el álbum.", effect: { samples: 2, photo: "epica", streak: 1 }, rover: "La guardé en alta. De nada." } },
  { min: 10, outcome: { tier: "muyBueno", title: "Atajo entre las crestas", text: "Encontrás un paso más corto: la vuelta te va a costar menos.", effect: { samples: 1, shortcut: 10, streak: 1 }, rover: "Encima ahorramos camino. Hoy estás iluminado." } },
  { min: 8, outcome: { tier: "bueno", title: "Una veta brillante", text: "Sulfatos en una grieta. Muestra para la bodega y una foto.", effect: { samples: 1, photo: "comun" }, rover: "Esa va para la bodega, cuidadito." } },
  { min: 6, outcome: { tier: "calma", title: "Nada por acá", text: "Paso tranquilo. Solo polvo y silencio.", effect: {}, rover: "Momento zen marciano. No cuesta oxígeno." } },
  { min: 4, outcome: { tier: "molesto", title: "Piedra suelta", text: "Resbalás y perdés tiempo acomodándote.", effect: { o2: -8 }, rover: "Mirabas el horizonte, no el piso." } },
  { min: -99, outcome: { tier: "desastre", title: "Ráfaga de polvo", text: "El viento te frena en seco. Esperás a que pase.", effect: { o2: -20, streak: -1 }, rover: "Te dije que hoy había viento. Bueno, no te lo dije. Pero lo pensé." } },
];

const SCIENCE: RollTable = [
  { min: 11, outcome: { tier: "epico", title: "Muestra de libro", text: "Venas de sulfato de calcio perfectas. Foto rara incluida.", effect: { samples: 3, photo: "rara" }, rover: "¿Puedo decir que estoy orgulloso? Lo digo." } },
  { min: 7, outcome: { tier: "bueno", title: "Buena muestra", text: "El taladro entra limpio. Dos muestras.", effect: { samples: 2 }, rover: "Bien ahí. Bodega." } },
  { min: -99, outcome: { tier: "molesto", title: "Muestra chiquita", text: "La roca se desarma. Te llevás lo que se puede.", effect: { samples: 1 }, rover: "Peor es nada. Literalmente." } },
];

const RARE: RollTable = [
  { min: 12, outcome: { tier: "epico", title: "¡Un meteorito de hierro!", text: "Metálico, pesado, imposible de confundir. Foto épica y mucha ciencia.", effect: { samples: 3, photo: "epica", streak: 1 }, rover: "¡NO! ¡Mirá eso! Perdón, me emocioné. Soy un rover profesional." } },
  { min: 8, outcome: { tier: "bueno", title: "Hallazgo raro", text: "Nódulos que no esperabas acá. Foto rara para el álbum.", effect: { samples: 2, photo: "rara", streak: 1 }, rover: "Esto no estaba en el plan. Me encanta." } },
  { min: 5, outcome: { tier: "calma", title: "Era una piedra muy creída", text: "Brillaba, eso sí. Nada más.", effect: {}, rover: "Le doy eso: brillaba." } },
  { min: -99, outcome: { tier: "desastre", title: "Terreno flojo", text: "Te hundís hasta el tobillo y salir lleva un rato.", effect: { o2: -15, streak: -1 }, rover: "Técnicamente encontraste algo: un problema." } },
];

const FOG: RollTable = [
  { min: 9, outcome: { tier: "epico", title: "Del otro lado, una sorpresa", text: "La niebla escondía una ladera llena de vetas. Foto rara.", effect: { samples: 3, photo: "rara" }, rover: "Vale, retiro lo que dije de la niebla." } },
  { min: 5, outcome: { tier: "calma", title: "Cruzaste a ciegas", text: "Sin datos y sin sorpresas. Seguís entero, con una foto de recuerdo.", effect: { photo: "comun" }, rover: "Respiré por los dos. Bueno, no respiro." } },
  { min: -99, outcome: { tier: "desastre", title: "Perdiste el rumbo", text: "Sin referencias, das vueltas hasta encontrar el camino.", effect: { o2: -25, streak: -1 }, rover: "Para eso existen los datos, ¿viste?" } },
];

/* ---------- Eventos por tipo de lugar ---------- */

const RARE_TITLES = ["Algo brilla en el horizonte", "Una roca con forma rara", "Un reflejo entre las crestas"];

function terrainEvent(): EventDef {
  return {
    kind: "terreno",
    title: "Terreno abierto",
    text: "Crestas bajas y piedras sueltas. ¿Cómo avanzás?",
    options: [
      { id: "cuidado", label: "Ir con cuidado", detail: "+6 min · +1 a la tirada", cost: 6, roll: { table: TERRAIN, bonus: 1, good: 8 } },
      { id: "rapido", label: "Ir rápido", detail: "Sin costo extra", cost: 0, roll: { table: TERRAIN, good: 8 } },
    ],
  };
}

function scienceEvent(): EventDef {
  return {
    kind: "ciencia",
    title: "Afloramiento",
    text: "Capas expuestas, ideales para muestrear. La parada lleva tiempo.",
    options: [
      { id: "muestrear", label: "Muestrear", detail: "30 min · tirada", cost: 30, roll: { table: SCIENCE, good: 7 } },
      { id: "seguir", label: "Seguir de largo", detail: "No gastás nada", cost: 0, outcome: { tier: "calma", title: "Seguiste de largo", text: "Lo anotás para otra salida.", effect: {}, rover: "Prudente. Aburrido, pero prudente." } },
    ],
  };
}

function rareEvent(rng: Rng): EventDef {
  return {
    kind: "raro",
    title: RARE_TITLES[randInt(rng, 0, RARE_TITLES.length - 1)]!,
    text: "No figura en ningún mapa. Puede ser un hallazgo, o una pérdida de tiempo.",
    options: [
      { id: "investigar", label: "Investigar de cerca", detail: "25 min · con 8 o más, hallazgo", cost: 25, roll: { table: RARE, good: 8 } },
      { id: "seguir", label: "Seguir de largo", detail: "No gastás nada", cost: 0, outcome: { tier: "calma", title: "Seguiste de largo", text: "Te quedás con la duda.", effect: {}, rover: "Yo hubiera ido. Pero bueno, yo no respiro." } },
    ],
  };
}

function fogEvent(): EventDef {
  return {
    kind: "niebla",
    title: "Zona sin datos",
    text: "Curiosity nunca midió acá. Vas a ciegas: puede salir muy bien o muy mal.",
    options: [{ id: "cruzar", label: "Cruzar a ciegas", detail: "Tirada sin red", cost: 0, roll: { table: FOG, good: 5 } }],
  };
}

function refugeEvent(): EventDef {
  return {
    kind: "refugio",
    title: "Refugio",
    text: "El rover te espera con un tanque de repuesto.",
    options: [
      { id: "tanque", label: "Cambiar el tanque", detail: "5 min · +30 min de oxígeno", cost: 5, outcome: { tier: "bueno", title: "Tanque nuevo", text: "Respirás tranquilo otra vez.", effect: { o2: 30 }, rover: "Servicio técnico a domicilio." } },
    ],
  };
}

function goalEvent(): EventDef {
  return {
    kind: "objetivo",
    title: "Nódulos del Nodo 4",
    text: "Concreciones milimétricas de salmueras tardías. Es lo que viniste a buscar.",
    options: [
      { id: "muestrear", label: "Muestrear los nódulos", detail: "45 min · objetivo cumplido", cost: 45, outcome: { tier: "epico", title: "Objetivo cumplido", text: "Los nódulos van a la bodega. Ahora, a volver.", effect: { samples: 2, photo: "rara", objective: true }, rover: "Lo logramos. Ahora no te mueras en la vuelta, ¿sí?" } },
      { id: "dejar", label: "Dejarlo para otra salida", detail: "No gastás nada", cost: 0, outcome: { tier: "calma", title: "Lo dejaste", text: "Ya sabés el camino.", effect: {}, rover: "La próxima es la vencida." } },
    ],
  };
}

/** El evento que aparece al llegar a un lugar. */
export function eventFor(kind: NodeKind, rng: Rng): EventDef | null {
  switch (kind) {
    case "terreno":
      return terrainEvent();
    case "ciencia":
      return scienceEvent();
    case "raro":
      return rareEvent(rng);
    case "niebla":
      return fogEvent();
    case "refugio":
      return refugeEvent();
    case "objetivo":
      return goalEvent();
    default:
      return null;
  }
}

export function lookup(table: RollTable, total: number): Outcome {
  return (table.find((row) => total >= row.min) ?? table[table.length - 1]!).outcome;
}
