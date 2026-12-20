import type { HomePhase } from "./phase";

/** Tamaño visible de la escena en unidades del mundo (cámara ortográfica). */
export type Viewport = { width: number; height: number };

export type PlanetLayout = {
  /** Centro del planeta. */
  position: [number, number, number];
  /** Radio del planeta (la esfera tiene radio 1 y se escala con esto). */
  radius: number;
};

export const isPortrait = (vp: Viewport) => vp.width / vp.height < 1;

/** Radio de referencia para el zoom de Explorar (el home viejo, a media pantalla). */
export function homeRadius(vp: Viewport) {
  return isPortrait(vp) ? vp.width * 0.76 : vp.height * 0.61;
}

/** Radio del planeta en el home: entra entero, con un poco de aire arriba y abajo. */
export function homePlanetRadius(vp: Viewport) {
  return isPortrait(vp) ? vp.width * 0.56 : vp.height * 0.42;
}

/**
 * Dónde va el planeta en cada fase. Es una función pura para poder testearla
 * y para que la escena 3D solo tenga que perseguir estos valores.
 */
export function computePlanetLayout(phase: HomePhase, vp: Viewport): PlanetLayout {
  const portrait = isPortrait(vp);
  const r = homeRadius(vp);

  if (phase === "explore") {
    // Gale queda en el centro de la pantalla (la rotación lo pone de frente).
    return { position: [0, 0, 0], radius: r * 3 };
  }

  if (phase === "play") {
    // El planeta baja y crece hasta quedar como horizonte en el tercio inferior.
    const radius = portrait ? vp.width * 1.3 : vp.width * 0.825;
    const horizonY = -vp.height * 0.21;
    return { position: [0, horizonY - radius, 0], radius };
  }

  // Home: escritorio = mitad derecha; celu = arriba al centro. Se ve el planeta entero.
  const hr = homePlanetRadius(vp);
  if (portrait) {
    return { position: [0, vp.height * 0.24, 0], radius: hr };
  }
  return { position: [vp.width * 0.235, 0, 0], radius: hr };
}
