/**
 * Marte "realista" sin texturas: relieve procedural (fbm + cráteres), casquete
 * polar, terminador y atmósfera. Encima van hasta tres escáneres que siguen la
 * curvatura de la esfera:
 *   A. barrido global (sage): un plano que baja de polo a polo;
 *   B. meridiano (lila): un gran círculo que gira con el planeta;
 *   C. foco en Gale (blanco): retícula con grilla y un pulso que se expande.
 * Además hay un "pulso de alerta" que se dispara al ir a Explorar o Jugar.
 *
 * El retro sutil sale de renderizar el canvas a baja resolución (se estira con
 * `image-rendering: pixelated`) más un dithering Bayer leve.
 */

const common = /* glsl */ `
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ring(float v, float w){ return exp(-(v * v) / (w * w)); }
const vec3 SAGE = vec3(0.482, 0.663, 0.635);
const vec3 LILAC = vec3(0.647, 0.620, 0.816);
const vec3 INK = vec3(0.925, 0.918, 0.957);
`;

export const planetVertex = /* glsl */ `
varying vec3 vObj;
varying vec3 vView;
void main() {
  vObj = normalize(position);
  vView = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const planetFragment = /* glsl */ `
varying vec3 vObj;
varying vec3 vView;
uniform vec3 uLight;
uniform float uPxR;
uniform vec3 uGale;
uniform vec4 uScanA;
uniform vec3 uScanB;
uniform float uScanC;
uniform vec3 uMix;
uniform float uPulse;
uniform vec3 uPulseColor;
uniform float uDither;
${common}
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++){ s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
float craters(vec3 p){ vec3 i = floor(p), f = fract(p); float h = 0.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec3 g = vec3(float(x), float(y), float(z));
    if (hash(i + g + 3.3) > 0.55) continue;
    vec3 o = vec3(hash(i + g), hash(i + g + 11.3), hash(i + g + 27.1));
    float r = 0.12 + 0.28 * hash(i + g + 5.7); float d = length(g + o - f) / r;
    if (d < 1.0) h += -0.7 * (1.0 - d * d) + 0.9 * smoothstep(0.72, 1.0, d);
    else if (d < 1.4) h += 0.25 * (1.4 - d) / 0.4;
  }
  return h; }
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);

void main() {
  vec3 n = normalize(vView);
  vec3 q = normalize(vObj);

  float h = fbm(q * 2.4) * 0.55 + craters(q * 5.0) * 0.10 + craters(q * 12.0) * 0.05 + fbm(q * 18.0) * 0.12;
  float gd = acos(clamp(dot(q, uGale), -1.0, 1.0));
  float gk = gd / 0.055;
  if (gk < 1.4) h += gk < 1.0 ? -0.55 * (1.0 - gk * gk) + 0.7 * smoothstep(0.75, 1.0, gk) + 0.45 * exp(-gk * gk * 18.0) : 0.15 * (1.4 - gk) / 0.4;

  float alb = smoothstep(0.32, 0.72, fbm(q * 1.3 + vec3(4.0)));
  vec3 base = mix(vec3(0.26, 0.13, 0.09), vec3(0.66, 0.34, 0.21), alb);
  base = mix(base, vec3(0.86, 0.56, 0.38), smoothstep(0.55, 0.85, h) * 0.6);
  base *= 0.82 + 0.35 * fbm(q * 30.0);
  float cap = smoothstep(0.94, 0.975, q.y + fbm(q * 6.0) * 0.05);
  base = mix(base, vec3(0.92, 0.88, 0.86), cap);

  // Relieve: el gradiente del alto en pantalla inclina la normal.
  vec2 g = vec2(dFdx(h), dFdy(h)) * uPxR * 0.016;
  g /= max(1.0, length(g) * 1.4); // tope: con mucho zoom el relieve no se quema a negro
  g *= smoothstep(0.0, 0.2, n.z); // en el borde la derivada salta: sin relieve ahí
  vec3 nn = normalize(n - vec3(g, 0.0));
  float lam = max(dot(nn, uLight), 0.0);
  float term = smoothstep(-0.05, 0.35, dot(n, uLight));
  vec3 c = base * (0.06 + 1.05 * lam) * (0.25 + 0.75 * term);
  c += vec3(0.85, 0.45, 0.32) * pow(1.0 - n.z, 3.0) * 0.45 * (0.3 + 0.7 * term);
  c += LILAC * pow(1.0 - n.z, 5.0) * 0.25;

  // A. Barrido global (en el espacio de la cámara, para que siempre baje).
  // Las líneas de A y B las dibuja la cáscara; acá va solo la estela sobre el suelo.
  if (uMix.x > 0.001) {
    float a = dot(n, uScanA.xyz) - uScanA.w;
    if (a > 0.0 && a < 0.22) {
      float f = (1.0 - a / 0.22) * uMix.x;
      c = mix(c, c * 0.6 + SAGE * 0.35, f * 0.55);
      c += SAGE * 0.10 * f * step(0.5, fract(a * 160.0));
    }
  }
  // B. Meridiano (en el espacio del planeta, gira con él).
  if (uMix.y > 0.001) {
    float b = dot(q, uScanB);
    if (b < 0.0 && b > -0.12) c = mix(c, c * 0.7 + LILAC * 0.25, (1.0 + b / 0.12) * 0.35 * uMix.y);
  }
  // C. Foco en Gale.
  if (uMix.z > 0.001) {
    vec3 e1 = normalize(cross(uGale, vec3(0.0, 1.0, 0.0)));
    vec3 e2 = cross(uGale, e1);
    float ang = atan(dot(q, e2), dot(q, e1));
    float rad = 0.12;
    float k = uMix.z;
    if (gd < rad) {
      vec2 tp = vec2(dot(q, e1), dot(q, e2)) * 90.0;
      vec2 gl = abs(fract(tp) - 0.5);
      c += INK * 0.10 * (1.0 - gd / rad) * step(0.46, max(gl.x, gl.y)) * k;
    }
    c += INK * ring(gd - rad, 0.0014) * 0.9 * step(0.0, sin(ang * 36.0)) * k;
    c += INK * ring(gd - 0.07, 0.0011) * 0.55 * k;
    c += SAGE * ring(gd - (0.015 + uScanC * 0.105), 0.0022) * (1.0 - uScanC) * 1.4 * k;
    float arm = step(0.045, gd) * step(gd, 0.085);
    c += INK * (ring(dot(q, e1), 0.0011) + ring(dot(q, e2), 0.0011)) * arm * 0.9 * k;
  }
  // Pulso de alerta: un frente que sale de Gale y recorre el planeta.
  if (uPulse >= 0.0) {
    float pr = uPulse * 1.9;
    float fade = 1.0 - uPulse;
    c += uPulseColor * ring(gd - pr, 0.012 + uPulse * 0.02) * 1.6 * fade;
    c += uPulseColor * step(gd, pr) * 0.10 * fade;
  }

  // Dithering Bayer leve (parte del retro sutil).
  if (uDither > 0.0) {
    ivec2 ip = ivec2(mod(gl_FragCoord.xy, 4.0));
    float bd = (BAYER[ip.y * 4 + ip.x] + 0.5) / 16.0 - 0.5;
    float lv = mix(64.0, 14.0, uDither);
    c = floor(c * lv + 0.5 + bd) / lv;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

/** Cáscara apenas más grande que el planeta: los anillos A y B se ven pasar por detrás. */
export const shellVertex = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const shellFragment = /* glsl */ `
varying vec3 vPos;
uniform vec4 uScanA;
uniform vec3 uScanBView;
uniform vec3 uMix;
${common}
void main() {
  float vis = gl_FrontFacing ? 0.9 : 0.35;
  vec3 c = SAGE * ring(dot(vPos, uScanA.xyz) - uScanA.w, 0.0035) * 1.4 * uMix.x;
  c += LILAC * ring(dot(vPos, uScanBView), 0.003) * 1.1 * uMix.y;
  gl_FragColor = vec4(c * vis, 1.0);
}
`;

/** Halo de atmósfera y aura galáctica, en un plano de frente a la cámara. */
export const glowVertex = /* glsl */ `
varying vec2 vUv2;
void main() {
  vUv2 = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const glowFragment = /* glsl */ `
varying vec2 vUv2;
uniform vec3 uLight;
uniform float uPulse;
uniform vec3 uPulseColor;
${common}
void main() {
  float r = length(vUv2);
  if (r < 1.0) discard;
  float lit = clamp(dot(normalize(vUv2), uLight.xy) * 0.6 + 0.55, 0.0, 1.0);
  vec3 c = mix(LILAC, vec3(0.85, 0.48, 0.34), lit) * exp(-(r - 1.0) * 26.0) * 0.55;
  c += LILAC * exp(-(r - 1.0) * 5.0) * 0.06;
  if (uPulse >= 0.0) c += uPulseColor * ring(r - 1.0 - uPulse * 0.9, 0.01 + uPulse * 0.03) * (1.0 - uPulse) * 0.8;
  gl_FragColor = vec4(c, 1.0);
}
`;
