import { BOXWORK_WAYPOINT_NODES } from "~/data/boxwork_mission";
import type { DataOrigin, TelemetryRecord, WaypointNode, WaypointNodeType } from "~/types/mission";

/** Una parada del explorador, armada a partir del dataset curado del proyecto. */
export type Stop = {
  id: string;
  number: number;
  title: string;
  kind: string;
  sol: string;
  photo: { src: string; alt: string; credit: string; width: number; height: number };
  description: string;
  map: { x: number; y: number };
  elevation: number;
  slope: number;
  historic: boolean;
  excluded: boolean;
  groups: { title: string; records: TelemetryRecord[] }[];
};

const KIND: Record<WaypointNodeType, string> = {
  inicio_seguro: "Base segura",
  punto_ruta: "Punto de ruta",
  parada_cientifica: "Parada científica",
  obstaculo_exclusion: "Zona excluida",
  desvio_simulado: "Desvío simulado",
};

/** Versiones en alta de las fotos de cada nodo (las del dataset son recortes). */
const PHOTO: Record<string, { src: string; width: number; height: number }> = {
  PIA26552: { src: "/imagenes/video_ia/1_escena1_PIA26552_HD.jpg", width: 1280, height: 720 },
  PIA26364: { src: "/imagenes/video_ia/2_escena2_PIA26364_HD.jpg", width: 1280, height: 720 },
  PIA26558: { src: "/imagenes/video_ia/3_escena4_PIA26558_HD.jpg", width: 1280, height: 720 },
  PIA26697: { src: "/imagenes/4_muestreo_nodulos_PIA26697.jpg", width: 256, height: 256 },
};

/** "Nodo 3: Parada Científica 1 — Crestas Minerales Boxwork" → "Crestas Minerales Boxwork". */
function shortTitle(node: WaypointNode) {
  const afterColon = node.nombre.split(":").slice(1).join(":").trim() || node.nombre;
  const parts = afterColon.split("—").map((p) => p.trim());
  return parts[parts.length - 1] ?? afterColon;
}

function toStop(node: WaypointNode): Stop {
  const pov = node.imagenPov;
  const photo = PHOTO[pov.codigoPia] ?? { src: pov.archivoLocal, width: 1280, height: 720 };
  return {
    id: node.id,
    number: node.orden,
    title: shortTitle(node),
    kind: KIND[node.tipo],
    sol: pov.sol,
    photo: { ...photo, alt: pov.titulo, credit: `${pov.camara} · ${pov.sol} · ${pov.codigoPia}` },
    description: pov.descripcionHud.replace(/^[A-ZÁÉÍÓÚÑ ]+:\s*/, ""),
    map: { x: node.coordenadasMapa.xPercent, y: node.coordenadasMapa.yPercent },
    elevation: node.coordenadasMapa.elevacionM,
    slope: node.riesgoTramo.pendienteGrados,
    historic: node.esRutaHistoricaCuriosity,
    excluded: node.tipo === "obstaculo_exclusion",
    groups: [
      { title: "Terreno", records: node.capas.movilidadTerreno },
      { title: "Seguridad", records: node.capas.seguridadSupervivencia },
      { title: "Ciencia", records: node.capas.interesCientifico },
    ],
  };
}

export const STOPS: Stop[] = [...BOXWORK_WAYPOINT_NODES].sort((a, b) => a.orden - b.orden).map(toStop);

export const ORIGIN_LABEL: Record<DataOrigin, string> = {
  medido: "Medido",
  derivado: "Derivado",
  simulado: "Simulado",
};

export const ORIGIN_COLOR: Record<DataOrigin, string> = {
  medido: "text-[#9FCBC4]",
  derivado: "text-[#C4BFE6]",
  simulado: "text-[#E3A9B6]",
};

export function formatValue(r: TelemetryRecord) {
  if (r.valor === null) return null;
  if (typeof r.valor === "number") {
    const n = r.valor.toLocaleString("es-AR", { maximumFractionDigits: 2 });
    return r.unidad === "°" ? `${n}°` : `${n} ${r.unidad}`;
  }
  return r.valor;
}
