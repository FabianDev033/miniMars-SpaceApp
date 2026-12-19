import { GALE, latLonToVector, type Vec3 } from "~/domain/geo";

/**
 * Marte procedural con colores sólidos (sin texturas): ruido 3D posterizado en
 * pocos tonos, casquetes polares, algunos cráteres y el cráter Gale con su
 * marcador punteado. Más adelante se puede cambiar por un mapa real de NASA.
 */

/** Cráteres decorativos: [lat, lon, radio angular en radianes]. */
const DECOR_CRATERS: [number, number, number][] = [
  [22, 120, 0.05],
  [-28, 160, 0.035],
  [10, 175, 0.025],
  [-40, 110, 0.06],
  [35, 150, 0.03],
  [-12, 95, 0.04],
  [5, 205, 0.045],
];

export const CRATER_COUNT = DECOR_CRATERS.length;
export const craterCenters: Vec3[] = DECOR_CRATERS.map(([lat, lon]) => latLonToVector(lat, lon));
export const craterRadii: number[] = DECOR_CRATERS.map(([, , r]) => r);
export const galeCenter: Vec3 = latLonToVector(GALE.latDeg, GALE.lonDeg);

export const marsVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormalV;
  void main() {
    vPos = normalize(position);
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const marsFragment = /* glsl */ `
  precision highp float;
  varying vec3 vPos;
  varying vec3 vNormalV;

  uniform vec3 uLight;
  uniform vec3 uGale;
  uniform float uMarker;
  uniform float uCaps;
  uniform vec3 uCraters[${CRATER_COUNT}];
  uniform float uCraterR[${CRATER_COUNT}];

  const vec3 C_DARK  = vec3(0.561, 0.310, 0.239); // #8F4F3D
  const vec3 C_BASE  = vec3(0.659, 0.376, 0.290); // #A8604A
  const vec3 C_MID   = vec3(0.702, 0.416, 0.322); // #B36A52
  const vec3 C_LIGHT = vec3(0.725, 0.451, 0.361); // #B9735C
  const vec3 C_DEEP  = vec3(0.478, 0.263, 0.204); // #7A4334
  const vec3 C_CAP   = vec3(0.847, 0.812, 0.788); // #D8CFC9
  const vec3 C_VOID  = vec3(0.043, 0.047, 0.086); // #0B0C16
  const vec3 C_MARK  = vec3(0.624, 0.796, 0.769); // #9FCBC4

  // Simplex 3D (Ashima Arts / Stefan Gustavson, licencia MIT).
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

  float angleTo(vec3 p, vec3 c) {
    return acos(clamp(dot(p, c), -1.0, 1.0));
  }

  void main() {
    vec3 p = normalize(vPos);

    // Terreno: ruido + una franja oscura al sur del ecuador, en 4 tonos sólidos.
    float n = fbm(p * 2.2);
    float band = 1.0 - smoothstep(0.05, 0.42, abs(p.y + 0.12 + 0.16 * snoise(p * 1.4)));
    float t = n * 0.6 + 0.42 - band * 0.32;
    vec3 col = C_LIGHT;
    if (t < 0.64) col = C_MID;
    if (t < 0.53) col = C_BASE;
    if (t < 0.40) col = C_DARK;

    // Casquetes polares.
    float capN = step(0.9 + 0.035 * snoise(p * 7.0), p.y);
    float capS = step(0.94 + 0.03 * snoise(p * 6.0), -p.y);
    col = mix(col, C_CAP, max(capN, capS) * uCaps);

    // Cráteres decorativos: fondo oscuro + borde.
    for (int i = 0; i < ${CRATER_COUNT}; i++) {
      float d = angleTo(p, uCraters[i]);
      float r = uCraterR[i];
      if (d < r) col = mix(C_BASE, C_DARK, 0.6);
      if (abs(d - r) < r * 0.16) col = C_DEEP;
    }

    // Cráter Gale, con su montaña central (Mount Sharp).
    float dg = angleTo(p, uGale);
    if (dg < 0.03) col = C_DARK;
    if (abs(dg - 0.03) < 0.005) col = C_DEEP;
    if (dg < 0.01) col = C_MID;

    // Marcador punteado alrededor de Gale.
    vec3 up = abs(uGale.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(up, uGale));
    vec3 t2 = cross(uGale, t1);
    vec3 q = p - uGale * dot(p, uGale);
    float ang = atan(dot(q, t2), dot(q, t1));
    float dash = step(0.45, fract(ang * 16.0 / 6.28318));
    float ring = step(abs(dg - 0.068), 0.004);
    col = mix(col, C_MARK, ring * dash * uMarker);

    // Luz: un terminador corto, casi sólido, que oscurece hacia el fondo.
    float l = dot(normalize(vNormalV), normalize(uLight));
    float lit = smoothstep(-0.03, 0.09, l);
    col = mix(mix(col, C_VOID, 0.55), col, lit);

    gl_FragColor = vec4(col, 1.0);
  }
`;
