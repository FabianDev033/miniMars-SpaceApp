/**
 * Texturas que se calculan una sola vez en la GPU, así el raymarch del suelo
 * no tiene que recalcular el boxwork (Voronoi) cientos de veces por pixel.
 * Con eso el shader principal compila mucho más rápido (sobre todo en Windows,
 * donde ANGLE desenrolla los loops) y cada cuadro cuesta menos.
 *
 * - Tile del boxwork (repetible cada TILE unidades): R crestas, G muralla de la
 *   Cresta grande, B nódulos, A vetas minerales.
 * - Mapa de lugares (cubre el área del mapa): R cúpula del refugio (×DOME_K),
 *   G alto extra de crestas (/2), B zona de Ciencia, A zona de la Cresta grande.
 *
 * Se guardan en 8 bits (todo cabe en 0..1), que anda en cualquier GPU.
 */
import * as THREE from "three";

export const TILE = 8;
export const DOME_K = 7;

const vertex = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const noise = /* glsl */ `
float h2(vec2 p){ p = fract(p * vec2(0.3183, 0.3679) + 0.1); p *= 17.0; return fract(p.x * p.y * (p.x + p.y)); }
vec2 h22(vec2 p){ return vec2(h2(p), h2(p + vec2(17.3, 5.1))); }
// Ruido y celdas que se repiten cada P celdas (P entero): el tile no tiene costuras.
float n2p(vec2 x, float P){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, P), b = mod(i + 1.0, P);
  return mix(mix(h2(a), h2(vec2(b.x, a.y)), f.x), mix(h2(vec2(a.x, b.y)), h2(b), f.x), f.y); }
float cellsP(vec2 g, float P){ vec2 i = floor(g), f = fract(g); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(x, y); vec2 r = o + 0.1 + h22(mod(i + o, P)) * 0.8 - f; float d = length(r); if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return d2 - d1; }
float cellF1P(vec2 g, float P){ vec2 i = floor(g), f = fract(g); float d1 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(x, y); d1 = min(d1, length(o + 0.1 + h22(mod(i + o, P)) * 0.8 - f)); }
  return d1; }
`;

/** El boxwork de un tile de TILE×TILE unidades (frecuencias elegidas para que TILE × f sea entero). */
const tileFrag = /* glsl */ `
uniform vec2 uSize;
${noise}
void main(){
  vec2 p = gl_FragCoord.xy / uSize * ${TILE.toFixed(1)};
  const float T = ${TILE.toFixed(1)};
  // Crestas: celdas irregulares de distintos tamaños, de ancho y alto variables, algunas cortadas, y una red más fina adentro.
  vec2 w = p + (vec2(n2p(p * 2.0, T * 2.0), n2p(p * 2.0 + 9.0, T * 2.0)) - 0.5) * 0.16;
  float r = smoothstep(0.13 + 0.10 * n2p(p * 2.75 + 4.0, T * 2.75), 0.0, cellsP(w * 2.5, T * 2.5));
  r *= (0.45 + 0.55 * n2p(p * 2.25, T * 2.25)) * smoothstep(0.18, 0.42, n2p(p + 3.0, T) + 0.15);
  r = max(r, 0.45 * smoothstep(0.12, 0.0, cellsP(w * 6.25 + 11.0, T * 6.25)) * smoothstep(0.35, 0.7, n2p(p * 1.5 + 7.0, T * 1.5)));
  // Muralla de la Cresta grande.
  vec2 wb = p + (vec2(n2p(p * 1.5, T * 1.5), n2p(p * 1.5 + 4.0, T * 1.5)) - 0.5) * 0.16;
  float ridge = smoothstep(0.16, 0.0, cellsP(wb * 2.0 + 3.0, T * 2.0));
  // Nódulos.
  float nod = smoothstep(0.45, 0.0, cellF1P(p * 12.5, T * 12.5));
  // Vetas minerales claras (sulfato de calcio).
  vec2 q = p + vec2(n2p(p * 5.0, T * 5.0), n2p(p * 5.0 + 3.0, T * 5.0)) * 0.06;
  float v = max(smoothstep(0.14, 0.03, abs(n2p(q * 3.0, T * 3.0) - 0.5)), smoothstep(0.1, 0.02, abs(n2p(q * 6.0 + 5.0, T * 6.0) - 0.5)) * 0.7);
  gl_FragColor = vec4(clamp(r, 0.0, 1.0), ridge, nod, v);
}
`;

export const MAX_BAKE_SPOTS = 16;

/** Dónde está cada lugar y qué suelo deja alrededor. */
const spotFrag = /* glsl */ `
uniform vec2 uSize;
uniform vec4 uBox; // x0, d0, ancho, profundidad
uniform vec4 uSpot[${MAX_BAKE_SPOTS}];
void main(){
  vec2 p = uBox.xy + gl_FragCoord.xy / uSize * uBox.zw;
  float dome = 0.0, amp = 0.0, sci = 0.0, gm = 0.0;
  for (int i = 0; i < ${MAX_BAKE_SPOTS}; i++){
    float k = uSpot[i].z; if (k < 0.5) continue;
    vec2 dv = p - uSpot[i].xy; float r2 = dot(dv, dv);
    if (k < 1.5) amp = max(amp, 1.6 * exp(-r2 / 0.3));
    else if (k < 2.5) sci = max(sci, exp(-r2 / 0.36));
    else if (abs(k - 4.0) < 0.1) dome = max(dome, 0.12 * sqrt(max(0.0, 1.0 - r2 / 0.0225)) + 0.008 * smoothstep(0.1, 0.06, r2));
    else if (k > 4.5){ float m = exp(-r2 / 0.64); amp = max(amp, 1.5 * m); gm = max(gm, m); }
  }
  gl_FragColor = vec4(dome * ${DOME_K.toFixed(1)}, amp * 0.5, sci, gm);
}
`;

function bake(gl: THREE.WebGLRenderer, frag: string, w: number, h: number, uniforms: Record<string, THREE.IUniform>, wrap: THREE.Wrapping) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    wrapS: wrap,
    wrapT: wrap,
    depthBuffer: false,
    generateMipmaps: false,
  });
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: frag, uniforms: { ...uniforms, uSize: { value: new THREE.Vector2(w, h) } }, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const prev = gl.getRenderTarget();
  gl.setRenderTarget(rt);
  gl.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  gl.setRenderTarget(prev);
  mat.dispose();
  mesh.geometry.dispose();
  return rt;
}

/** Tile del boxwork, 1024² (≈ 8 mm del mundo por texel). */
export const bakeTile = (gl: THREE.WebGLRenderer) => bake(gl, tileFrag, 1024, 1024, {}, THREE.RepeatWrapping);

export type SpotBox = { x0: number; d0: number; w: number; d: number };

/** Mapa de lugares sobre `box`, con ~1,6 cm por texel. */
export function bakeSpots(gl: THREE.WebGLRenderer, spots: { x: number; d: number; kind: number }[], box: SpotBox) {
  const list = Array.from({ length: MAX_BAKE_SPOTS }, (_, i) => {
    const s = spots[i];
    return new THREE.Vector4(s?.x ?? 0, s?.d ?? 0, s?.kind ?? 0, 0);
  });
  const w = Math.min(1024, Math.ceil(box.w / 0.016));
  const h = Math.min(2048, Math.ceil(box.d / 0.016));
  return bake(gl, spotFrag, w, h, { uBox: { value: new THREE.Vector4(box.x0, box.d0, box.w, box.d) }, uSpot: { value: list } }, THREE.ClampToEdgeWrapping);
}

/** Caja que cubre todos los lugares con margen. */
export function spotBox(spots: { x: number; d: number }[]): SpotBox {
  if (!spots.length) return { x0: 0, d0: 0, w: 1, d: 1 };
  const xs = spots.map((s) => s.x);
  const ds = spots.map((s) => s.d);
  const x0 = Math.min(...xs) - 1.4;
  const d0 = Math.min(...ds) - 1.4;
  return { x0, d0, w: Math.max(...xs) + 1.4 - x0, d: Math.max(...ds) + 1.4 - d0 };
}
