import type { NodeKind } from "~/domain/game/map";

export const KIND_LABEL: Record<NodeKind, string> = {
  base: "Base",
  terreno: "Terreno",
  ciencia: "Afloramiento",
  raro: "Lugar raro",
  niebla: "Niebla",
  refugio: "Refugio",
  objetivo: "Objetivo",
};

export const KIND_HINT: Record<NodeKind, string> = {
  base: "Punto de partida y de vuelta",
  terreno: "Tirada común",
  ciencia: "Muestras, si te detenés",
  raro: "Puede dar una foto rara",
  niebla: "Sin datos: todo o nada",
  refugio: "Tanque de repuesto",
  objetivo: "Los nódulos del Nodo 4",
};

/** Íconos de línea, 20 px, del color del texto. */
export function KindIcon({ kind, size = 20 }: { kind: NodeKind; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (kind) {
    case "base":
      return (
        <svg {...common}>
          <path d="M3.5 9.5 10 4l6.5 5.5V16h-13z" />
          <path d="M8 16v-4h4v4" />
        </svg>
      );
    case "terreno":
      return (
        <svg {...common}>
          <path d="M2.5 15.5 7.5 7l3 5 2-3 5 6.5z" />
        </svg>
      );
    case "ciencia":
      return (
        <svg {...common}>
          <circle cx="8.5" cy="8.5" r="4.5" />
          <path d="m12 12 4.5 4.5" />
        </svg>
      );
    case "raro":
      return (
        <svg {...common}>
          <path d="M10 2.5c.6 3.6 1.9 4.9 5.5 5.5-3.6.6-4.9 1.9-5.5 5.5-.6-3.6-1.9-4.9-5.5-5.5 3.6-.6 4.9-1.9 5.5-5.5z" />
          <path d="M15.5 13.5c.2 1.2.8 1.8 2 2-1.2.2-1.8.8-2 2-.2-1.2-.8-1.8-2-2 1.2-.2 1.8-.8 2-2z" />
        </svg>
      );
    case "niebla":
      return (
        <svg {...common}>
          <path d="M3 7h10M6 10.5h11M3 14h9" />
        </svg>
      );
    case "refugio":
      return (
        <svg {...common}>
          <path d="M2.5 16 10 4l7.5 12z" />
          <path d="M10 10v6" />
        </svg>
      );
    case "objetivo":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="6.5" />
          <circle cx="10" cy="10" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}
