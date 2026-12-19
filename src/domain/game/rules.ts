/**
 * Reglas fijas de la salida. Salen del motor del proyecto original:
 * tanque de 0,38 kg a 0,076 kg/h (NASA BVAD) = 5 h, y reserva del 25 %.
 */
export const TANK_MIN = 300;
export const RESERVE_MIN = 75;

export const STREAK_MIN = -3;
export const STREAK_MAX = 3;

/** Volver es más corto que ir: el camino ya es conocido. */
export const RETURN_FACTOR = 0.8;

/** Después de esta cantidad de resultados malos seguidos, la racha sube sola. */
export const PITY_AFTER = 2;

export const clampStreak = (n: number) => Math.max(STREAK_MIN, Math.min(STREAK_MAX, n));
