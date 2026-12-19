import { GALE, latLonToVector, type Vec3 } from "~/domain/geo";

/**
 * Marte "virtualizado" en dotwork: miles de puntos sobre la esfera cuyo tamaño
 * sale del relieve (ruido 3D) y de la luz, como un halftone. Debajo hay una
 * esfera oscura con una grilla de meridianos y un borde de luz (fresnel).
 * No usa texturas: se puede cambiar por un mapa real de NASA más adelante.
 */

/** Cráteres decorativos: [lat, lon, radio angular en radianes]. */
const DECOR_CRATERS: [number, number, number][] = [
  [22, 120, 0.06],
  [-28, 160, 0.045],
  [10, 175, 0.035],
  [-40, 110, 0.07],
  [35, 150, 0.04],
  [-12, 95, 0.05],
  [5, 205, 0.055],
];

export const CRATER_COUNT = DECOR_CRATERS.length;
export const craterCenters: Vec3[] = DECOR_CRATERS.map(([lat, lon]) => latLonToVector(lat, lon));
export const craterRadii: number[] = DECOR_CRATERS.map(([, , r]) => r);
export const galeCenter: Vec3 = latLonToVector(GALE.latDeg, GALE.lonDeg);

/** Generador pseudoaleatorio con semilla (mulberry32). */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Corre cada punto un poco al azar y lo vuelve a poner sobre la esfera.
 * Rompe el patrón de espiral (moiré) que deja la distribución de Fibonacci.
 */
function jitter(pos: Float32Array, amount: number, seed: number) {
  const rand = seeded(seed);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]! + (rand() - 0.5) * amount;
    const y = pos[i + 1]! + (rand() - 0.5) * amount;
    const z = pos[i + 2]! + (rand() - 0.5) * amount;
    const l = Math.hypot(x, y, z);
    pos[i] = x / l;
    pos[i + 1] = y / l;
    pos[i + 2] = z / l;
  }
  return pos;
}

/** Puntos repartidos parejo sobre la esfera (espiral de Fibonacci + ruido). */
export function fibonacciSphere(count: number) {
  const pos = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const phi = i * golden;
    pos[i * 3] = Math.cos(phi) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(phi) * r;
  }
  return jitter(pos, Math.sqrt((4 * Math.PI) / count) * 0.55, 11);
}

/**
 * Puntos densos en un casquete alrededor de `center` (capa de detalle para
 * cuando la cámara se acerca a Gale).
 */
export function fibonacciCap(count: number, center: Vec3, capAngle: number) {
  const pos = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const minZ = Math.cos(capAngle);
  // Base ortonormal con `center` como eje.
  const [cx, cy, cz] = center;
  const up: Vec3 = Math.abs(cy) < 0.99 ? [0, 1, 0] : [1, 0, 0];
  let tx = up[1] * cz - up[2] * cy;
  let ty = up[2] * cx - up[0] * cz;
  let tz = up[0] * cy - up[1] * cx;
  const tl = Math.hypot(tx, ty, tz);
  tx /= tl; ty /= tl; tz /= tl;
  const bx = cy * tz - cz * ty;
  const by = cz * tx - cx * tz;
  const bz = cx * ty - cy * tx;
  for (let i = 0; i < count; i++) {
    const z = 1 - (1 - minZ) * ((i + 0.5) / count);
    const r = Math.sqrt(1 - z * z);
    const phi = i * golden;
    const a = Math.cos(phi) * r;
    const b = Math.sin(phi) * r;
    pos[i * 3] = tx * a + bx * b + cx * z;
    pos[i * 3 + 1] = ty * a + by * b + cy * z;
    pos[i * 3 + 2] = tz * a + bz * b + cz * z;
  }
  const area = 2 * Math.PI * (1 - minZ);
  return jitter(pos, Math.sqrt(area / count) * 0.55, 23);
}

// Simplex 3D (Ashima Arts / Stefan Gustavson, licencia MIT).
const NOISE = /* glsl */ `
  vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + 2.0 * C.xxx;
    vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
  float fbm(vec3 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += amp * snoise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return sum * 0.5 + 0.5;
  }
`;

/* ---------- Puntos (dotwork) ---------- */

export const dotsVertex = /* glsl */ `
  uniform float uPx;      // radio del planeta en píxeles del dispositivo
  uniform float uSize;    // tamaño relativo del punto (la capa densa usa puntos más chicos)
  uniform float uLayer;   // 0 = capa global, 1 = capa de detalle alrededor de Gale
  uniform float uDetail;  // 0..1: cuánto se ve la capa de detalle (sube en Explorar)
  uniform vec3 uLight;    // dirección de la luz en espacio de cámara
  uniform vec3 uGale;
  uniform float uMarker;
  uniform float uCaps;
  uniform vec3 uCraters[${CRATER_COUNT}];
  uniform float uCraterR[${CRATER_COUNT}];

  varying vec3 vColor;
  varying float vAlpha;

  const vec3 C_LOW   = vec3(0.494, 0.267, 0.212); // #7E4436
  const vec3 C_MID   = vec3(0.702, 0.416, 0.322); // #B36A52
  const vec3 C_HIGH  = vec3(0.871, 0.604, 0.486); // #DE9A7C
  const vec3 C_CAP   = vec3(0.871, 0.843, 0.824); // #DED7D2
  const vec3 C_NIGHT = vec3(0.290, 0.212, 0.239); // #4A363D
  const vec3 C_MARK  = vec3(0.624, 0.796, 0.769); // #9FCBC4

  ${NOISE}

  float angleTo(vec3 p, vec3 c) { return acos(clamp(dot(p, c), -1.0, 1.0)); }

  void main() {
    vec3 p = normalize(position);

    // Relieve: ruido + franja oscura al sur del ecuador.
    float n = fbm(p * 2.3);
    float band = 1.0 - smoothstep(0.05, 0.42, abs(p.y + 0.12 + 0.16 * snoise(p * 1.4)));
    float elev = clamp(n * 1.15 - band * 0.35, 0.0, 1.0);

    vec3 col = elev < 0.42 ? C_LOW : (elev < 0.6 ? C_MID : C_HIGH);
    float sizeK = 0.45 + 0.55 * elev;

    // Cráteres: interior hundido (puntos chicos) y borde marcado (puntos claros).
    for (int i = 0; i < ${CRATER_COUNT}; i++) {
      float d = angleTo(p, uCraters[i]);
      float r = uCraterR[i];
      if (d < r * 0.85) { sizeK *= 0.55; col = C_LOW; }
      else if (d < r * 1.1) { sizeK = 1.0; col = C_HIGH; }
    }

    // Casquetes polares.
    float cap = max(step(0.9 + 0.035 * snoise(p * 7.0), p.y), step(0.94 + 0.03 * snoise(p * 6.0), -p.y));
    col = mix(col, C_CAP, cap * uCaps);

    // Cráter Gale: cuenca, Mount Sharp en el medio y anillo del marcador.
    float dg = angleTo(p, uGale);
    if (dg < 0.032) { sizeK *= 0.6; col = C_LOW; }
    if (dg < 0.012) { sizeK = 0.9; col = C_HIGH; }
    float ring = step(0.062, dg) * step(dg, 0.078);
    col = mix(col, C_MARK, ring * uMarker);
    sizeK = mix(sizeK, 1.05, ring * uMarker);

    // Luz: halftone (más luz = punto más grande) y lado nocturno apagado.
    vec3 nV = normalize(normalMatrix * p);
    float lit = clamp(dot(nV, uLight), 0.0, 1.0);
    float halftone = 0.16 + 0.84 * smoothstep(0.0, 0.85, lit);
    vColor = mix(C_NIGHT, col, smoothstep(0.0, 0.35, lit) * 0.85 + 0.15);
    vAlpha = 0.55 + 0.45 * smoothstep(0.0, 0.3, lit);

    // Al acercarse a Gale, la capa densa reemplaza a la global en esa zona.
    float near = 1.0 - smoothstep(0.52, 0.66, dg);
    vAlpha *= uLayer > 0.5 ? uDetail * near : 1.0 - uDetail * near;

    vec3 lifted = p * (1.0 + elev * 0.004);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(lifted, 1.0);
    gl_PointSize = vAlpha < 0.01 ? 0.0 : max(1.0, uPx * uSize * sizeK * halftone);
  }
`;

export const dotsFragment = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float aa = fwidth(d);
    float a = 1.0 - smoothstep(0.5 - aa * 1.5, 0.5, d);
    if (a <= 0.01) discard;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

/* ---------- Esfera base: grilla + borde de luz ---------- */

export const coreVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormalV;
  void main() {
    vPos = normalize(position);
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const coreFragment = /* glsl */ `
  precision highp float;
  varying vec3 vPos;
  varying vec3 vNormalV;
  uniform vec3 uLight;
  uniform float uGrid;

  const vec3 C_CORE = vec3(0.078, 0.067, 0.110);  // #14111C
  const vec3 C_GRID = vec3(0.235, 0.204, 0.290);  // #3C344A
  const vec3 C_RIM  = vec3(0.753, 0.518, 0.439);  // #C08470

  float line(float v, float step_) {
    float f = abs(fract(v / step_ + 0.5) - 0.5) * step_;
    float w = fwidth(v) * 0.9;
    return 1.0 - smoothstep(0.0, w, f);
  }

  void main() {
    vec3 p = normalize(vPos);
    float lat = asin(clamp(p.y, -1.0, 1.0));
    float lon = atan(p.x, p.z);
    float g = max(line(lat, 0.2618), line(lon, 0.2618)); // cada 15°

    vec3 n = normalize(vNormalV);
    float lit = clamp(dot(n, uLight), 0.0, 1.0);
    vec3 col = C_CORE * (0.7 + 0.5 * lit);
    col = mix(col, C_GRID, g * uGrid * (0.45 + 0.55 * lit));

    // Borde de luz: se ve el volumen sin perder los colores sólidos.
    float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    col += C_RIM * fres * (0.25 + 0.55 * lit);

    gl_FragColor = vec4(col, 1.0);
  }
`;
