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

export const MAX_FOG = 6;
/** Lugares del mapa con suelo propio (ver `spotKind` en TerrainScene). */
export const MAX_SPOTS = 16;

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
uniform vec4 uSpot[${MAX_SPOTS}];
uniform vec3 uBurstCol;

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
vec2 h22(vec2 p){ return vec2(h2(p), h2(p + vec2(17.3, 5.1))); }
float cells(vec2 g){ vec2 i = floor(g), f = fract(g); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(x, y); vec2 r = o + 0.1 + h22(i + o) * 0.8 - f; float d = length(r); if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return d2 - d1; }
// Boxwork: celdas irregulares de distintos tamaños, crestas de ancho y alto variables, algunas cortadas, y una red más fina adentro.
float crest(vec2 p){
  vec2 w = p + (vec2(n2(p * 1.9), n2(p * 1.9 + 9.0)) - 0.5) * 0.16;
  float r = smoothstep(0.13 + 0.10 * n2(p * 2.7 + 4.0), 0.0, cells(w / 0.40));
  r *= (0.45 + 0.55 * n2(p * 2.3)) * smoothstep(0.18, 0.42, n2(p * 0.9 + 3.0) + 0.15);
  r = max(r, 0.45 * smoothstep(0.12, 0.0, cells(w / 0.17 + 11.0)) * smoothstep(0.35, 0.7, n2(p * 1.4 + 7.0)));
  return clamp(r, 0.0, 1.0); }
float cellF1(vec2 g){ vec2 i = floor(g), f = fract(g); float d1 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(x, y); d1 = min(d1, length(o + 0.1 + h22(i + o) * 0.8 - f)); }
  return d1; }
float bigRidge(vec2 p){ vec2 w = p + (vec2(n2(p * 1.5), n2(p * 1.5 + 4.0)) - 0.5) * 0.16; return smoothstep(0.16, 0.0, cells(w / 0.5 + 3.0)); }
float spotK(vec2 p, float k, float R){ float s = 0.0;
  for (int i = 0; i < ${MAX_SPOTS}; i++){ if (abs(uSpot[i].z - k) < 0.1){ vec2 dv = p - uSpot[i].xy; s = max(s, exp(-dot(dv, dv) / (R * R))); } }
  return s; }
// Una pasada por los lugares: alto extra de las crestas y altura de cúpula, muralla y nódulos.
vec2 spotH(vec2 p, float detail){ float amp = 0.0, h = 0.0;
  for (int i = 0; i < ${MAX_SPOTS}; i++){
    float k = uSpot[i].z; if (k < 0.5) continue;
    vec2 dv = p - uSpot[i].xy; float r2 = dot(dv, dv); if (r2 > 1.6) continue;
    if (k < 1.5) amp = max(amp, 1.6 * exp(-r2 / 0.3));
    else if (abs(k - 4.0) < 0.1) h += 0.12 * sqrt(max(0.0, 1.0 - r2 / 0.0225)) + 0.008 * smoothstep(0.1, 0.06, r2);
    else if (k > 4.5){ float m = exp(-r2 / 0.6); amp = max(amp, 1.5 * m); h += 0.03 * exp(-r2 / 0.4) + 0.09 * m * bigRidge(p);
      if (detail > 0.0 && m > 0.05) h += m * 0.025 * smoothstep(0.45, 0.0, cellF1(p / 0.08)); }
  }
  return vec2(amp, h); }
float big(vec2 p){ float dm = length(vec2(p.x - 20.0, p.y - 44.0)); float rim = dm - 60.0;
  return 3.6 * exp(-dm * dm / 100.0) + 0.9 * exp(-dm * dm / 600.0) + 1.8 * exp(-rim * rim / 50.0); }
float H(vec2 p, float detail){ vec2 sp = spotH(p, detail); float h = elevS(p) + big(p) + 0.024 * (1.0 + sp.x) * crest(p) + sp.y;
  if (detail > 0.0) h += (n2(p * 7.0) - 0.5) * 0.018 + (n2(p * 26.0) - 0.5) * 0.006 + (fbm(p * 0.35) - 0.5) * 0.3 * smoothstep(8.0, 25.0, p.y - uCamD);
  return h; }

void main(){
  vec2 px = vec2(gl_FragCoord.x / uRes.x * uView.x, uView.y - gl_FragCoord.y / uRes.y * uView.y);
  vec3 ro = vec3(0.0, CAMH, uCamD);
  vec3 rd = vec3((px.x - uCam.x) / uCam.z, -(px.y - uCam.y) / uCam.z, 1.0);
  float t = 0.3, lt = t; bool hit = false;
  for (int i = 0; i < 300; i++){
    vec3 p = ro + rd * t;
    if (p.y - H(p.xz, 0.0) < 0.0){ hit = true; break; }
    lt = t; t += max(0.004, t * 0.02);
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
    for (int i = 0; i < 24; i++){ vec3 q = sp + L * st; float d = q.y - H(q.xz, 0.0); sh = min(sh, clamp(10.0 * d / st, 0.0, 1.0)); st += 0.03 + st * 0.15; if (st > 5.0) break; }
    float cr = crest(p.xz) * smoothstep(12.0, 3.0, t);
    vec3 dark = vec3(0.28, 0.14, 0.10), mid = vec3(0.62, 0.32, 0.20), light = vec3(0.86, 0.56, 0.38);
    vec3 alb = mix(dark, mid, smoothstep(0.25, 0.75, fbm(p.xz * 1.6)));
    alb *= 0.78 + 0.4 * n2(p.xz * 11.0);
    alb = mix(alb, light, cr * 0.8);
    // Ciencia: vetas minerales claras (sulfato de calcio) cruzando la roca.
    float sci = spotK(p.xz, 2.0, 0.6);
    if (sci > 0.01){ vec2 q = p.xz + vec2(n2(p.xz * 5.0), n2(p.xz * 5.0 + 3.0)) * 0.06;
      float v = max(smoothstep(0.14, 0.03, abs(n2(q * 3.0) - 0.5)), smoothstep(0.1, 0.02, abs(n2(q * 6.0 + 5.0) - 0.5)) * 0.7);
      alb = mix(alb, vec3(0.93, 0.88, 0.80), v * sci); }
    // Refugio: cúpula blanca sobre una plataforma.
    float rf = 0.0;
    for (int i = 0; i < ${MAX_SPOTS}; i++){ if (abs(uSpot[i].z - 4.0) < 0.1){ float r = length(p.xz - uSpot[i].xy); rf = max(rf, smoothstep(0.155, 0.14, r));
      alb = mix(alb, vec3(0.42, 0.40, 0.42), smoothstep(0.32, 0.28, r) * smoothstep(0.15, 0.16, r) * 0.6); } }
    alb = mix(alb, vec3(0.86, 0.86, 0.9), rf);
    // Cresta grande: muralla clara y nódulos oscuros.
    float gm = spotK(p.xz, 5.0, 0.8);
    float gr = 0.0;
    if (gm > 0.01){ alb = mix(alb, vec3(0.24, 0.13, 0.10), smoothstep(0.4, 0.1, cellF1(p.xz / 0.08)) * gm * 0.8); gr = bigRidge(p.xz) * gm; alb = mix(alb, vec3(0.95, 0.8, 0.6), gr * 0.7); }
    col = alb * (uAmb * (0.6 + 0.6 * nn.y) + uSunCol * lam * (0.25 + 0.75 * sh));
    col += LILAC * 0.025 * nn.y;
    col += vec3(0.89, 0.79, 0.61) * gr * (0.06 + 0.03 * sin(uTime * 1.5 + p.x * 8.0));
    for (int i = 0; i < ${MAX_SPOTS}; i++){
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
  for (int i = 0; i < ${MAX_SPOTS}; i++){
    if (abs(uSpot[i].z - 3.0) > 0.1) continue;
    vec3 nd0 = normalize(rd);
    vec3 c = vec3(uSpot[i].x, 0.15, uSpot[i].y); float tm = hit ? t * length(rd) : 200.0;
    vec3 dv = ro + nd0 * clamp(dot(c - ro, nd0), 0.0, tm) - c;
    float a = atan(dv.z, dv.x) + uTime * 0.3;
    float w = fbm(vec2(a * 1.3, dv.y * 4.0 - uTime * 0.2) + length(dv.xz) * 3.0);
    col = mix(col, vec3(0.48, 0.46, 0.62), exp(-dot(dv.xz, dv.xz) / 0.25) * smoothstep(0.4, 0.0, abs(dv.y)) * smoothstep(0.35, 0.8, w) * 0.7);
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
      float crv = crest(hp);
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
