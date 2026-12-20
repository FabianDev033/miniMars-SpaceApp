/**
 * Terreno del sector boxwork visto desde el casco. Es un raymarch de un campo
 * de alturas sobre un cuadrado que tapa la pantalla: relieve suave (igual al
 * de `view.ts`), crestas de boxwork, Mount Sharp y el borde del cráter al
 * fondo, sombras del sol bajo y polvo hacia el horizonte. Donde no hay datos
 * (niebla) se tiñe de lila.
 *
 * La luz depende de la hora del día de la salida (uniforms uSun..., daytime.ts).
 *
 * Cada lugar tiene su suelo (uSpot): crestas más altas en la Cresta, vetas
 * claras en Ciencia, niebla que gira, cúpula en el Refugio y una muralla con
 * nódulos en la Cresta grande.
 *
 * Al caer el dado reacciona el suelo de la parada (uBurst): polvo en las caras
 * malas, onda de escáner que prende las crestas en las buenas.
 *
 * Con `uTime` pasan sombras de nubes y polvo rasante, así el suelo se ve vivo.
 *
 * El retro es el mismo del home: canvas a baja resolución + dithering Bayer.
 */

import { DOME_K, TILE } from "./terrainBake";
import { RELIEF_BOX } from "./relief";
import { WAVES_ON_REAL } from "./view";

export const MAX_FOG = 6;
/** Lugares del mapa con suelo propio (ver `spotKind` en TerrainScene). */
export const MAX_SPOTS = 16;
/** Niebla y refugios con efecto propio por pixel (luz, remolino): pocos, para que el loop sea corto. */
export const MAX_LIT = 6;

export const terrainVertex = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const terrainFragment = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uView;
uniform vec3 uCam; // cx, horizonte, foco (px CSS)
uniform float uCamD;
uniform float uDither;
uniform float uTime;
uniform vec4 uFog[${MAX_FOG}];
// Hora del día (ver daytime.ts).
uniform vec3 uSun, uSunCol, uAmb, uSkyLo, uGlow, uHaze;
uniform float uGlowK, uFogK, uStars, uMist;
// Reacción al dado: x, d, edad (s), tipo (0 nada, 1 polvo, 2 resbalón, 2.6 común, 3 raro, 3.5 épico, 4 legendario).
uniform vec4 uBurst;
// Lugares: x, d, tipo (1 cresta, 2 ciencia, 3 niebla, 4 refugio, 5 cresta grande), 0.
uniform vec4 uSpot[${MAX_LIT}]; // solo niebla (3) y refugio (4); el resto va en la textura de lugares
// Calidad baja (GPU lenta): menos pasos, sombra corta y sin niebla volumétrica ni remolinos.
uniform float uLite;
uniform vec3 uBurstCol;
uniform sampler2D uTile, uSpots, uRock, uRelief;
uniform float uReliefOn;
uniform vec4 uSpotBox; // x0, d0, ancho, profundidad
// Clima: remolinos de polvo a lo lejos (0..1) y tormenta (0..1).
uniform float uDevils, uStorm;

const float CAMH = 0.65, PI = 3.14159265;
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
const vec3 VOID = vec3(0.043, 0.047, 0.086);
const vec3 LILAC = vec3(0.647, 0.620, 0.816);

float h2(vec2 p){ p = fract(p * vec2(0.3183, 0.3679) + 0.1); p *= 17.0; return fract(p.x * p.y * (p.x + p.y)); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * n2(p); p = p * 2.07 + 3.1; a *= 0.5; } return s; }
vec2 uvOf(vec2 p){ return vec2(p.x / 1.875 + 0.5, p.y / 2.4); }
float elevS(vec2 p){ vec2 q = uvOf(p); return (0.5 * sin(q.x * 4.1 + q.y * 2.3) + 0.3 * sin(q.x * 9.7 - q.y * 6.1) + 0.2 * sin(q.y * 13.0 + q.x * 2.0)) * 0.075; }
// Boxwork y lugares precalculados (terrainBake.ts): una lectura de textura en vez de Voronoi.
vec4 tileAt(vec2 p){ return textureLod(uTile, p / ${TILE.toFixed(1)}, 0.0); } // crestas, muralla, nódulos, vetas
vec4 spotAt(vec2 p){ vec2 uv = (p - uSpotBox.xy) / uSpotBox.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  vec4 s = textureLod(uSpots, uv, 0.0); return vec4(s.r / ${DOME_K.toFixed(1)}, s.g * 2.0, s.b, s.a); } // cúpula, alto extra, ciencia, cresta grande
// Relieve real (HiRISE, ver relief.ts): R cerca, G lejos. Afuera del recorte vale 0.
vec2 reliefAt(vec2 p){ vec2 uv = ((p - vec2(${RELIEF_BOX.x0.toFixed(1)}, ${RELIEF_BOX.d0.toFixed(1)})) / ${RELIEF_BOX.step.toFixed(2)} + 0.5) / vec2(${RELIEF_BOX.w.toFixed(1)}, ${RELIEF_BOX.h.toFixed(1)});
  return textureLod(uRelief, uv, 0.0).rg; }
float ground(vec2 p){ if (uReliefOn < 0.5) return elevS(p);
  vec2 r = reliefAt(p); return r.x + ${WAVES_ON_REAL.toFixed(2)} * elevS(p) + r.y * smoothstep(4.0, 14.0, p.y - uCamD); }
float big(vec2 p){ float dm = length(vec2(p.x - 20.0, p.y - 44.0)); float rim = dm - 60.0;
  return 3.6 * exp(-dm * dm / 100.0) + 0.9 * exp(-dm * dm / 600.0) + 1.8 * exp(-rim * rim / 50.0); }
float H(vec2 p, float detail){ vec4 tl = tileAt(p), sm = spotAt(p);
  float h = ground(p) + big(p) + 0.024 * (1.0 + sm.g) * tl.r + sm.r + sm.a * (0.03 + 0.09 * tl.g);
  if (detail > 0.0) h += sm.a * 0.025 * tl.b + (n2(p * 7.0) - 0.5) * 0.018 + (n2(p * 26.0) - 0.5) * 0.006 + (fbm(p * 0.35) - 0.5) * (0.3 - 0.2 * uReliefOn) * smoothstep(8.0, 25.0, p.y - uCamD);
  return h; }

void main(){
  vec2 px = vec2(gl_FragCoord.x / uRes.x * uView.x, uView.y - gl_FragCoord.y / uRes.y * uView.y);
  vec3 ro = vec3(0.0, CAMH, uCamD);
  vec3 rd = vec3((px.x - uCam.x) / uCam.z, -(px.y - uCam.y) / uCam.z, 1.0);
  float t = 0.3, lt = t; bool hit = false;
  for (int i = 0; i < 300; i++){
    vec3 p = ro + rd * t;
    float dh = p.y - H(p.xz, 0.0);
    if (dh < 0.0){ hit = true; break; }
    lt = t; t += max(max(0.004, t * (0.02 + 0.015 * uLite)), dh * 0.4);
    if (t > 130.0 || p.y > 6.0) break;
  }
  vec3 col;
  vec3 L = normalize(uSun);
  float sd = max(dot(normalize(rd), L), 0.0);
  if (hit){
    float a = lt, b = t;
    for (int i = 0; i < 6; i++){ float m = 0.5 * (a + b); vec3 p = ro + rd * m; if (p.y - H(p.xz, 1.0) < 0.0) b = m; else a = m; }
    t = b; vec3 p = ro + rd * t;
    float e = 0.004 * max(1.0, t);
    float hc = H(p.xz, 1.0);
    vec3 nn = normalize(vec3(hc - H(p.xz + vec2(e, 0.0), 1.0), e, hc - H(p.xz + vec2(0.0, e), 1.0)));
    float lam = max(dot(nn, L), 0.0);
    float sh = 1.0, st = 0.02; vec3 sp = vec3(p.x, hc + 0.003, p.z);
    float sMax = uLite > 0.5 ? 1.2 : 5.0;
    for (int i = 0; i < 20; i++){ vec3 q = sp + L * st; float d = q.y - H(q.xz, 0.0); sh = min(sh, clamp(10.0 * d / st, 0.0, 1.0)); st += 0.03 + st * 0.15; if (st > sMax) break; }
    vec4 tl = tileAt(p.xz), sm = spotAt(p.xz);
    float cr = tl.r * smoothstep(12.0, 3.0, t);
    vec3 dark = vec3(0.28, 0.14, 0.10), mid = vec3(0.62, 0.32, 0.20), light = vec3(0.86, 0.56, 0.38);
    vec3 alb = mix(dark, mid, smoothstep(0.25, 0.75, fbm(p.xz * 1.6)));
    // Texturas reales de Mastcam (R arena, G grava, B roca): arena en lo plano entre crestas,
    // roca en las paredes y crestas (proyección triplanar), grava en el resto. Se funden con la distancia.
    float near = smoothstep(9.0, 2.0, t);
    alb *= mix(0.78 + 0.4 * n2(p.xz * 11.0), 1.0, near * 0.7);
    alb = mix(alb, light, cr * 0.8);
    if (near > 0.0){
      float slope = 1.0 - nn.y;
      float wRock = clamp(smoothstep(0.1, 0.35, slope) + cr * 0.55, 0.0, 1.0);
      float wSand = (1.0 - wRock) * smoothstep(0.5, 0.15, tl.r) * smoothstep(0.62, 0.38, fbm(p.xz * 0.9 + 3.1));
      float wGrav = max(0.0, 1.0 - wRock - wSand);
      // Mip a mano (dentro del raymarch no hay derivadas confiables): tamaño del píxel sobre el suelo.
      float fp = t * (uView.y / uRes.y) / uCam.z / max(dot(nn, -normalize(rd)), 0.15) * 256.0; // medio mip más nítido: grano retro
      float sand = textureLod(uRock, p.xz * 0.45, log2(max(1.0, fp * 0.45))).r;
      float grav = textureLod(uRock, p.xz * 0.35 + 0.37, log2(max(1.0, fp * 0.35))).g;
      vec3 bw = nn * nn; bw /= bw.x + bw.y + bw.z;
      float lr = log2(max(1.0, fp * 0.3));
      float rk = textureLod(uRock, p.xz * 0.3, lr).b * bw.y;
      if (uLite < 0.5) rk += textureLod(uRock, vec2(p.z, p.y * 2.0) * 0.3, lr).b * bw.x + textureLod(uRock, vec2(p.x, p.y * 2.0) * 0.3, lr).b * bw.z;
      else rk += 0.5 * (bw.x + bw.z);
      float det = sand * wSand + grav * wGrav + rk * wRock;
      alb *= 1.0 + clamp((det - 0.5) * 2.4, -1.0, 1.0) * 0.6 * near;
      alb *= mix(vec3(1.0), vec3(1.07, 1.0, 0.9), wSand * near * 0.6);
      alb *= mix(vec3(1.0), vec3(0.9, 0.9, 0.98), wRock * near * 0.4);
    }
    // Ciencia: vetas minerales claras cruzando la roca.
    alb = mix(alb, vec3(0.93, 0.88, 0.80), tl.a * sm.b);
    // Refugio: cúpula blanca sobre una plataforma gris.
    alb = mix(alb, vec3(0.42, 0.40, 0.42), smoothstep(0.001, 0.006, sm.r) * 0.6);
    alb = mix(alb, vec3(0.86, 0.86, 0.9), smoothstep(0.009, 0.016, sm.r));
    // Cresta grande: nódulos oscuros y muralla clara.
    float gr = tl.g * sm.a;
    alb = mix(alb, vec3(0.24, 0.13, 0.10), tl.b * sm.a * 0.8);
    alb = mix(alb, vec3(0.95, 0.8, 0.6), gr * 0.7);
    col = alb * (uAmb * (0.6 + 0.6 * nn.y) + uSunCol * lam * (0.25 + 0.75 * sh));
    col += LILAC * 0.025 * nn.y;
    col += vec3(0.89, 0.79, 0.61) * gr * (0.06 + 0.03 * sin(uTime * 1.5 + p.x * 8.0));
    for (int i = 0; i < ${MAX_LIT}; i++){
      if (uSpot[i].z < 0.5) break;
      vec2 dv = p.xz - uSpot[i].xy; float r2 = dot(dv, dv);
      if (abs(uSpot[i].z - 4.0) < 0.1){
        col += vec3(0.62, 0.8, 0.77) * (0.25 * exp(-r2 / 0.15) * (0.8 + 0.2 * sin(uTime * 2.0)) + 1.2 * exp(-r2 / 0.0008));
      } else if (abs(uSpot[i].z - 3.0) < 0.1){
        float r = sqrt(r2); float a = atan(dv.y, dv.x) + uTime * 0.25 + r * 3.0;
        float sw = fbm(vec2(cos(a), sin(a)) * r * 3.5 + vec2(uTime * 0.05, 0.0));
        col = mix(col, vec3(0.42, 0.40, 0.56), exp(-r2 / 0.4) * smoothstep(0.3, 0.75, sw) * 0.8);
      }
    }
    // Sombras de nubes de polvo que viajan con el viento y polvo rasante.
    float cs = fbm(p.xz * 0.22 + vec2(uTime * 0.05, uTime * 0.018));
    col *= 0.74 + 0.36 * smoothstep(0.32, 0.68, cs);
    float gust = fbm(vec2(p.x * 0.9 - uTime * 0.35, p.z * 2.2 + uTime * 0.05));
    col = mix(col, uHaze * 1.6, smoothstep(0.55, 0.85, gust) * 0.18 * smoothstep(1.0, 6.0, t));
    for (int i = 0; i < ${MAX_FOG}; i++){
      vec2 fd = (p.xz - uFog[i].xy) * vec2(1.0, 1.6);
      float fk = exp(-dot(fd, fd) / 0.25) * uFog[i].z;
      col = mix(col, vec3(0.40, 0.38, 0.52), clamp(fk * 0.75, 0.0, 0.75));
    }
    // Neblina baja de la mañana en los pozos.
    float low = smoothstep(0.02, -0.06, hc - elevS(p.xz) * 0.2);
    float mf = fbm(p.xz * 0.6 + vec2(uTime * 0.02, 0.0));
    col = mix(col, uHaze * 1.5, uMist * low * smoothstep(0.3, 0.8, mf) * 0.45 * smoothstep(0.8, 4.0, t));
    float fog = 1.0 - exp(-t * uFogK);
    float haze = 0.85 + 0.3 * fbm(vec2(px.x * 0.004 - uTime * 0.03, px.y * 0.012));
    col = mix(col, uHaze * haze + uGlow * pow(sd, 6.0) * uGlowK * 0.6, fog * 0.9);
  } else {
    float up = clamp((uCam.y + 30.0 - px.y) / (uView.y * 0.29), 0.0, 1.0);
    col = mix(uSkyLo, VOID, pow(up, 0.55));
    col += uGlow * uGlowK * (0.45 * pow(sd, 90.0) + 0.22 * pow(sd, 8.0)) * (1.0 - up * 0.5);
    col += uSunCol * smoothstep(0.99975, 0.99988, sd) * 0.9;
    vec2 q0 = px - vec2(uView.x * 0.8, uView.y * 0.13); col += LILAC * 0.08 * exp(-dot(q0, q0) / (uView.y * uView.y * 0.2)) * (1.0 - uGlowK * 0.5);
    float s = h2(floor(px / 1.5) + 7.0);
    if (s > 0.9975) col += vec3(0.9) * (s - 0.9975) / 0.0025 * up * uStars;
  }
  // Niebla que se levanta y gira sobre su lugar.
  for (int i = 0; i < ${MAX_LIT}; i++){
    if (uSpot[i].z < 0.5 || uLite > 0.5) break;
    if (abs(uSpot[i].z - 3.0) > 0.1) continue;
    vec3 nd0 = normalize(rd);
    vec3 c = vec3(uSpot[i].x, 0.15, uSpot[i].y); float tm = hit ? t * length(rd) : 200.0;
    vec3 dv = ro + nd0 * clamp(dot(c - ro, nd0), 0.0, tm) - c;
    float a = atan(dv.z, dv.x) + uTime * 0.3;
    float w = fbm(vec2(a * 1.3, dv.y * 4.0 - uTime * 0.2) + length(dv.xz) * 3.0);
    col = mix(col, vec3(0.48, 0.46, 0.62), exp(-dot(dv.xz, dv.xz) / 0.25) * smoothstep(0.4, 0.0, abs(dv.y)) * smoothstep(0.35, 0.8, w) * 0.7);
  }
  // Clima: remolinos de polvo que cruzan a lo lejos y tormenta que baja la visibilidad.
  if (uDevils > 0.01 && uLite < 0.5){
    vec3 nw = normalize(rd);
    float tm = hit ? t * length(rd) : 300.0;
    for (int i = 0; i < 3; i++){
      float fi = float(i);
      vec2 base = vec2(-14.0 + mod(uTime * (0.54 + 0.21 * fi) + fi * 11.0, 28.0), uCamD + 9.0 + fi * 5.5);
      vec2 o = ro.xz - base, dd = nw.xz;
      vec3 q = ro + nw * clamp(-dot(o, dd) / max(dot(dd, dd), 1e-4), 0.0, tm);
      float y = q.y - elevS(base) - big(base);
      float wob = sin(y * 1.7 + uTime * 2.0 + fi) * 0.18 * y;
      float r = length(q.xz - base - vec2(wob, 0.0)), R = 0.12 + y * 0.22;
      float a = atan(q.z - base.y, q.x - base.x - wob) * 2.0 - uTime * 4.0 + y * 3.0;
      float tw = 0.6 + 0.4 * sin(a + fbm(vec2(y * 3.0, uTime) + fi) * 4.0);
      float dens = exp(-r * r / (R * R)) * smoothstep(3.2, 0.6, y) * smoothstep(-0.05, 0.2, y) * tw;
      col = mix(col, uHaze * 2.0 + vec3(0.05, 0.03, 0.0), clamp(dens * 0.55 * uDevils, 0.0, 0.7));
    }
  }
  if (uStorm > 0.01){
    float far = hit ? 1.0 - exp(-t * 0.22) : 1.0;
    vec3 sc = mix(uHaze * 1.4, vec3(0.36, 0.2, 0.13), 0.5);
    float rol = fbm(vec2(px.x * 0.006 - uTime * 0.9, px.y * 0.02 + uTime * 0.1));
    col = mix(col, sc * (0.75 + 0.5 * rol), uStorm * clamp(far * 0.92 + 0.05, 0.0, 0.95));
    float streak = smoothstep(0.62, 0.9, fbm(vec2(px.x * 0.004 - uTime * 2.6, px.y * 0.09)));
    col = mix(col, sc * 1.8, streak * uStorm * 0.35);
    col *= 1.0 - 0.25 * uStorm;
  }
  // Reacción al dado: polvo que se levanta (caras malas) u onda de escáner (buenas).
  float age = uBurst.z, kind = uBurst.w;
  if (kind > 0.5){
    vec3 bc = vec3(uBurst.x, H(uBurst.xy, 0.0), uBurst.y);
    vec3 nd = normalize(rd);
    if (kind < 2.5){
      float bs = kind < 1.5 ? 1.0 : 0.55;
      float tm = hit ? t * length(rd) : 200.0;
      vec3 c = bc + vec3(0.0, 0.05 + age * 0.12 * bs, 0.0);
      vec3 cp = ro + nd * clamp(dot(c - ro, nd), 0.0, tm);
      float R = (0.12 + age * 0.55) * bs;
      float dd = length((cp - c) * vec3(1.0, 1.5, 1.0));
      float puff = fbm(vec2(atan(cp.x - c.x, cp.z - c.z) * 1.6, (cp.y - c.y) * 6.0) + age * 0.8 + cp.xz * 3.0);
      float dens = smoothstep(R, R * 0.25, dd) * smoothstep(0.25, 0.75, puff + 0.25) * clamp(1.0 - age / 2.4, 0.0, 1.0) * smoothstep(0.0, 0.08, age);
      col = mix(col, uHaze * 1.9 + vec3(0.06, 0.03, 0.0), dens * 0.85 * bs);
    } else if (hit){
      vec2 hp = (ro + rd * t).xz;
      float dg = length(hp - uBurst.xy);
      bool leg = kind > 3.9;
      float Rr = age * (leg ? 1.9 : 1.35);
      float fade = clamp(1.0 - age / (leg ? 2.2 : 1.6), 0.0, 1.0);
      float ring = exp(-pow((dg - Rr) / 0.06, 2.0));
      float wake = smoothstep(Rr, Rr - 0.6, dg) * step(dg, Rr);
      float crv = tileAt(hp).r;
      float amp = leg ? 1.0 : (kind > 3.4 ? 0.9 : (kind > 2.9 ? 0.6 : 0.35));
      col += uBurstCol * amp * fade * (ring * (0.25 + 1.1 * crv) + wake * crv * 0.35 + exp(-dg * dg / 0.01) * exp(-age * 3.0) * 1.5);
      if (leg) col += uBurstCol * fade * exp(-pow((dg - Rr * 0.6) / 0.05, 2.0)) * crv * 0.6;
    }
  }
  col = pow(col, vec3(0.95));
  if (uDither > 0.0){
    ivec2 ip = ivec2(mod(gl_FragCoord.xy, 4.0));
    float bd = (BAYER[ip.y * 4 + ip.x] + 0.5) / 16.0 - 0.5;
    float lv = mix(64.0, 14.0, uDither);
    col = floor(col * lv + 0.5 + bd) / lv;
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
