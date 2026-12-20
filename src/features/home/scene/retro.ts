/**
 * Retro sutil: el canvas se dibuja a baja resolución y el navegador lo estira
 * sin suavizar (`image-rendering: pixelated`). Cada "pixel" mide esto en px CSS.
 */
export const RETRO_PIXEL = 2.5;
/** Intensidad del dithering Bayer del planeta (0 = nada, 1 = muy marcado). */
export const RETRO_DITHER = 0.6;
