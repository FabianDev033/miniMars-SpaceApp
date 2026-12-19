/**
 * Geometría básica de Marte, sin dependencias de React ni de Three.js.
 *
 * Convención (espacio local de la esfera, radio 1):
 *   - el eje Y apunta al polo norte;
 *   - longitud 0° mira hacia +Z (hacia la cámara cuando no hay rotación);
 *   - la longitud crece hacia +X (este).
 */

export type Vec3 = [number, number, number];

/** Centro aproximado del cráter Gale (≈5,4° S, 137,8° E). */
export const GALE = { latDeg: -5.4, lonDeg: 137.8 } as const;

const DEG = Math.PI / 180;

export function latLonToVector(latDeg: number, lonDeg: number, radius = 1): Vec3 {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  return [
    radius * Math.cos(lat) * Math.sin(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.cos(lon),
  ];
}

/**
 * Rotaciones que dejan el punto (lat, lon) mirando a la cámara (+Z).
 * Se aplican en dos grupos anidados: el interior gira en Y y el exterior en X.
 */
export function faceRotation(latDeg: number, lonDeg: number) {
  return { x: latDeg * DEG, y: -lonDeg * DEG };
}

/** Aplica primero rotY y después rotX, igual que los grupos anidados de la escena. */
export function rotateYX(v: Vec3, rotY: number, rotX: number): Vec3 {
  const [x, y, z] = v;
  const x1 = x * Math.cos(rotY) + z * Math.sin(rotY);
  const z1 = -x * Math.sin(rotY) + z * Math.cos(rotY);
  const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
  const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
  return [x1, y2, z2];
}

/** El ángulo equivalente a `target` más cercano a `current` (para girar por el camino corto). */
export function nearestAngle(current: number, target: number) {
  const twoPi = Math.PI * 2;
  const diff = ((((target - current) % twoPi) + twoPi * 1.5) % twoPi) - Math.PI;
  return current + diff;
}
