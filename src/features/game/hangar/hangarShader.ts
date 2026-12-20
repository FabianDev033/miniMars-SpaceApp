/**
 * El hangar en 3D retro: el traje y el rover hechos con funciones de
 * distancia (raymarching), con la ventana que da a Marte. Se dibuja a baja
 * resolución con el mismo dithering del terreno. Cada mejora cambia algo
 * visible: nivel 1 en teal, nivel 2 en dorado, el visor de color, la antena
 * que pasa a plato, las placas de escudo y la cámara doble.
 *
 * uLv: niveles en el orden tank, boots, visor, shield, tune, cam.
 * uHi: pieza resaltada (mismo orden) o -1.
 */
export const hangarVertex = `#version 300 es
in vec2 pos;
void main(){ gl_Position = vec4(pos, 0.0, 1.0); }`;

export const hangarFragment = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform float uLv[6]; uniform float uHi; uniform float uShift; uniform float uFlash; uniform vec3 uRo; uniform vec3 uTa;
out vec4 outC;
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
const vec3 LILAC = vec3(0.647, 0.620, 0.816);
const vec3 TEAL = vec3(0.62, 0.80, 0.77);
const vec3 GOLD = vec3(0.89, 0.79, 0.61);
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdRBox(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdCylZ(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float sdCylY(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec2 U(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
float h2(vec2 p){ p = fract(p * vec2(0.3183, 0.3679) + 0.1); p *= 17.0; return fract(p.x * p.y * (p.x + p.y)); }

/* traje: mira hacia -z. materiales 3 tela, 8 metal oscuro, 9 panel de pecho, 10 tanque, 11 botas, 12 visor */
vec2 suit(vec3 p){
  float bnd = length(p - vec3(0.0, 0.75, 0.05)) - 0.95;
  if (bnd > 0.2) return vec2(bnd, 3.0);
  float lt = uLv[0], lb = uLv[1], lv = uLv[2];
  vec3 q = vec3(abs(p.x), p.y, p.z);
  // piernas: muslo, rodilla, canilla
  float thigh = sdCap(q, vec3(0.1, 0.62, 0.0), vec3(0.11, 0.4, -0.01), 0.088);
  float shin = sdCap(q, vec3(0.11, 0.36, -0.01), vec3(0.115, 0.15, 0.0), 0.078);
  float knee = sdCylY(q - vec3(0.11, 0.38, -0.01), 0.088, 0.014);
  // torso duro, cintura, cadera
  float torso = sdRBox(p - vec3(0.0, 0.92, 0.0), vec3(0.2, 0.22, 0.13), 0.1);
  float waist = sdCylY(p - vec3(0.0, 0.7, 0.0), 0.165, 0.025);
  float hips = sdRBox(p - vec3(0.0, 0.62, 0.0), vec3(0.18, 0.07, 0.115), 0.06);
  // brazos: hombro, brazo, codo, antebrazo
  float sh = length(q - vec3(0.25, 1.06, 0.0)) - 0.088;
  float upper = sdCap(q, vec3(0.28, 1.02, 0.0), vec3(0.31, 0.84, -0.02), 0.066);
  float fore = sdCap(q, vec3(0.31, 0.82, -0.02), vec3(0.33, 0.66, -0.06), 0.06);
  float elbow = length(q - vec3(0.31, 0.83, -0.02)) - 0.07;
  float cloth = min(min(min(thigh, shin), min(torso, hips)), min(min(upper, fore), sh));
  // casco
  float helm = length(p - vec3(0.0, 1.29, 0.0)) - 0.165;
  cloth = min(min(cloth, helm), elbow);
  vec2 r = vec2(cloth, 3.0);
  float neck = sdCylY(p - vec3(0.0, 1.14, 0.0), 0.12, 0.022);
  float glove = length(q - vec3(0.335, 0.63, -0.07)) - 0.058;
  float lamp = sdRBox(q - vec3(0.155, 1.33, -0.02), vec3(0.025, 0.03, 0.05), 0.01);
  float rings = min(min(min(knee, waist), min(neck, glove)), lamp);
  rings = min(rings, sdCylY(q - vec3(0.31, 0.83, -0.02), 0.072, 0.012));
  r = U(r, vec2(rings, 8.0));
  // panel de pecho
  float chest = sdRBox(p - vec3(0.0, 0.9, -0.2), vec3(0.085, 0.05, 0.03), 0.012);
  r = U(r, vec2(chest, 9.0));
  // visor: más grande y con marco según nivel
  float vh = 0.075 + 0.02 * lv;
  float vis = max(length(p - vec3(0.0, 1.295, -0.012)) - 0.166, max(p.z + 0.06, abs(p.y - 1.3) - vh));
  r = U(r, vec2(vis, 12.0));
  // mochila (tanque)
  float pack = sdRBox(p - vec3(0.0, 0.94 + 0.02 * lt, 0.2 + 0.02 * lt), vec3(0.17 + 0.01 * lt, 0.21 + 0.035 * lt, 0.065 + 0.02 * lt), 0.035);
  float cyl = sdCylY(vec3(abs(p.x) - 0.09, p.y - 0.94, p.z - 0.29 - 0.03 * lt), 0.045 + 0.008 * lt, 0.17 + 0.03 * lt);
  if (lt > 0.5) pack = min(pack, cyl);
  r = U(r, vec2(pack, 10.0));
  // botas con suela
  float bh = 0.055 + 0.018 * lb;
  float boot = sdRBox(q - vec3(0.12, bh + 0.02, -0.03), vec3(0.09 + 0.008 * lb, bh, 0.13 + 0.01 * lb), 0.04);
  r = U(r, vec2(boot, 11.0));
  float sole = sdRBox(q - vec3(0.12, 0.018, -0.035), vec3(0.095 + 0.008 * lb, 0.018, 0.145 + 0.01 * lb), 0.01);
  r = U(r, vec2(sole, 8.0));
  return r;
}
/* rover: mira hacia +x. materiales 5 casco blanco, 6 ruedas, 8 metal, 7 panel, 13 escudo, 14 antena, 15 cámara */
vec2 rover(vec3 p){
  float bnd = length(p - vec3(0.0, 0.5, 0.0)) - 1.0;
  if (bnd > 0.2) return vec2(bnd, 5.0);
  float ls = uLv[3], lt = uLv[4], lc = uLv[5];
  vec3 a = vec3(p.x, p.y, abs(p.z));
  float body = sdRBox(p - vec3(0.0, 0.47, 0.0), vec3(0.44, 0.085, 0.27), 0.025);
  float rtg = sdCylZ(vec3(p.y - 0.58 - (p.x + 0.5) * 0.6, p.z, p.x + 0.55), 0.065 + 0.008 * sin(atan(p.y - 0.58, p.z) * 8.0), 0.1);
  vec2 r = vec2(body, 5.0);
  float deck = sdRBox(p - vec3(-0.06, 0.575, 0.0), vec3(0.32, 0.022, 0.25), 0.01);
  r = U(r, vec2(deck, 7.0));
  // ruedas con dibujo y maza
  vec3 w = a; w.z -= 0.43; float wi = clamp(floor(w.x / 0.43 + 0.5), -1.0, 1.0); w.x -= wi * 0.43; w.y -= 0.135;
  float ang = atan(w.y, w.x);
  float wh = sdCylZ(w, 0.135 + 0.006 * step(0.5, fract(ang * 3.82)), 0.052);
  r = U(r, vec2(wh, 6.0));
  float hub = sdCylZ(w - vec3(0.0, 0.0, 0.03), 0.05, 0.035);
  // balancín y bogie
  vec3 pv = vec3(0.06, 0.43, 0.36), bg = vec3(-0.22, 0.3, 0.38);
  float rock = min(sdCap(a, pv, vec3(0.43, 0.27, 0.38), 0.017), sdCap(a, pv, bg, 0.017));
  rock = min(rock, sdCap(a, vec3(0.43, 0.27, 0.38), vec3(0.43, 0.15, 0.4), 0.015));
  float bog = min(sdCap(a, bg, vec3(0.0, 0.2, 0.4), 0.015), sdCap(a, bg, vec3(-0.43, 0.2, 0.4), 0.015));
  bog = min(bog, min(sdCap(a, vec3(0.0, 0.2, 0.4), vec3(0.0, 0.14, 0.4), 0.013), sdCap(a, vec3(-0.43, 0.2, 0.4), vec3(-0.43, 0.14, 0.4), 0.013)));
  float joints = min(length(a - pv) - 0.03, length(a - bg) - 0.028);
  // mástil y brazo robótico plegado
  float mast = min(sdCap(p, vec3(0.3, 0.6, 0.17), vec3(0.3, 0.98, 0.17), 0.02), length(p - vec3(0.3, 0.8, 0.17)) - 0.028);
  float arm = min(sdCap(p, vec3(0.44, 0.44, -0.12), vec3(0.56, 0.5, -0.12), 0.018), sdCap(p, vec3(0.56, 0.5, -0.12), vec3(0.54, 0.36, 0.06), 0.016));
  float turret = sdRBox(p - vec3(0.55, 0.33, 0.08), vec3(0.04, 0.05, 0.05), 0.012);
  float metal = min(min(min(hub, rock), min(bog, joints)), min(min(mast, arm), min(turret, rtg)));
  r = U(r, vec2(metal, 8.0));
  // cabeza de cámaras
  vec3 hp = p - vec3(0.32, 1.03, 0.17);
  float head = sdRBox(hp, vec3(0.065 + 0.015 * lc, 0.045 + 0.01 * lc, 0.1 + 0.02 * lc), 0.012);
  float chem = sdCylZ(vec3(hp.y - 0.06 - 0.01 * lc, hp.z, hp.x), 0.03, 0.04);
  vec3 lp = hp - vec3(0.075 + 0.015 * lc, 0.0, 0.0);
  float lens = lc > 0.5 ? min(sdCylZ(vec3(lp.z - 0.055, lp.y, lp.x), 0.024 + 0.004 * lc, 0.02), sdCylZ(vec3(lp.z + 0.055, lp.y, lp.x), 0.024 + 0.004 * lc, 0.02)) : sdCylZ(vec3(lp.z - 0.04, lp.y, lp.x), 0.022, 0.018);
  r = U(r, vec2(min(min(head, chem), lens), 15.0));
  // antena: varilla, varilla con punta, plato
  float ant = sdCap(p, vec3(-0.34, 0.6, -0.18), vec3(-0.34, 0.78 + 0.16 * min(lt, 1.0), -0.18), 0.008);
  if (lt > 0.5) ant = min(ant, length(p - vec3(-0.34, 0.95, -0.18)) - 0.024);
  if (lt > 1.5){
    vec3 dp = p - vec3(-0.18, 0.8, 0.12); dp.xy = rot(-0.6) * dp.xy;
    float dish = max(length(dp - vec3(0.0, -0.14, 0.0)) - 0.16, abs(dp.y) - 0.01);
    dish = min(dish, min(sdCap(p, vec3(-0.18, 0.6, 0.12), vec3(-0.18, 0.78, 0.12), 0.014), length(dp - vec3(0.0, 0.05, 0.0)) - 0.018));
    ant = min(ant, dish);
  }
  r = U(r, vec2(ant, 14.0));
  // escudo: placa frontal y faldones
  if (ls > 0.5){
    float sp = sdRBox(p - vec3(0.47, 0.43, 0.0), vec3(0.02, 0.1, 0.25), 0.01);
    if (ls > 1.5) sp = min(sp, sdRBox(a - vec3(0.0, 0.31, 0.43), vec3(0.58, 0.016, 0.075), 0.008));
    r = U(r, vec2(sp, 13.0));
  }
  return r;
}
vec3 SUIT, ROVER; float RS, RR;
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = U(r, vec2(6.5 - length(p.xz - vec2(0.0, 0.8)), 2.0));
  vec3 sp = p - SUIT; sp.xz = rot(RS) * sp.xz;
  r = U(r, suit(sp));
  vec3 rp = p - ROVER; rp.xz = rot(RR) * rp.xz;
  r = U(r, rover(rp));
  return r;
}
vec3 nrm(vec3 p){ vec2 e = vec2(0.0015, 0.0); return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)); }
float shadow(vec3 ro, vec3 rd){ float s = 1.0, t = 0.02; for (int i = 0; i < 28; i++){ float h = map(ro + rd * t).x; s = min(s, 10.0 * h / t); t += clamp(h, 0.02, 0.2); if (s < 0.01 || t > 4.0) break; } return clamp(s, 0.0, 1.0); }
vec3 upCol(float l, vec3 base){ return l < 0.5 ? base : l < 1.5 ? TEAL : GOLD; }
void main(){
  SUIT = vec3(-0.78, 0.0, 0.05); ROVER = vec3(0.82, 0.0, 0.3);
  RS = 0.3 + 0.75 * sin(uTime * 0.3); RR = 2.4 + uTime * 0.22;
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y; uv.x += uShift;
  vec3 ro = uRo, ta = uTa;
  vec3 fw = normalize(ta - ro), rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw)), up = cross(fw, rt);
  vec3 rd = normalize(fw * 1.9 + rt * uv.x + up * uv.y);
  float t = 0.0; vec2 h = vec2(0.0);
  for (int i = 0; i < 110; i++){ h = map(ro + rd * t); if (h.x < 0.001 || t > 20.0) break; t += h.x; }
  vec3 col = vec3(0.02, 0.022, 0.04);
  if (t < 20.0){
    vec3 p = ro + rd * t, n = nrm(p);
    float m = h.y;
    vec3 L = normalize(vec3(-0.5, 0.85, -0.45));
    vec3 alb = vec3(0.8);
    float spec = 0.0;
    if (m < 1.5){
      float d1 = length(p.xz - SUIT.xz), d2 = length(p.xz - ROVER.xz);
      alb = vec3(0.075, 0.075, 0.105) * (0.85 + 0.3 * h2(floor(p.xz * 3.0)));
      float g = max(step(0.49, abs(fract(p.x) - 0.5)), step(0.49, abs(fract(p.z) - 0.5)));
      alb += vec3(0.05, 0.05, 0.07) * g;
      alb += vec3(0.16, 0.15, 0.22) * (smoothstep(0.02, 0.0, abs(d1 - 0.62)) + smoothstep(0.02, 0.0, abs(d2 - 0.78)));
      alb += vec3(0.05, 0.05, 0.08) * (smoothstep(0.62, 0.3, d1) + smoothstep(0.78, 0.3, d2));
    } else if (m < 2.5){
      float a = atan(p.x, p.z - 0.8);
      float rib = smoothstep(-0.008, 0.012, abs(fract(a * 5.0) - 0.5) - 0.46);
      alb = vec3(0.07, 0.068, 0.095) + vec3(0.05) * rib;
      bool win = abs(a) < 0.5 && p.y > 0.55 && p.y < 2.6 && rib < 0.5;
      if (win){
        float y = (p.y - 0.55) / 2.05;
        float hz = 0.32 + 0.05 * sin(a * 7.0) + 0.03 * sin(a * 19.0);
        vec3 sky = mix(vec3(0.26, 0.14, 0.13), vec3(0.04, 0.045, 0.085), smoothstep(hz, hz + 0.45, y));
        if (h2(floor(vec2(a * 420.0, y * 240.0))) > 0.994 && y > hz + 0.2) sky += vec3(0.5);
        vec3 grd = mix(vec3(0.34, 0.17, 0.11), vec3(0.18, 0.09, 0.07), smoothstep(hz, 0.0, y));
        vec3 sharp = vec3(0.3, 0.16, 0.13);
        float mtn = 0.42 + 0.2 * exp(-pow((a - 0.25) * 4.0, 2.0));
        col = y < hz ? grd : y < mtn && a > -0.1 ? sharp : sky;
        alb = vec3(-1.0);
      } else if (abs(a) < 0.53 && p.y > 0.5 && p.y < 2.65) alb = vec3(0.12, 0.115, 0.15);
    } else if (m < 3.5){ alb = vec3(0.8, 0.79, 0.83); }
    else if (m < 5.5){ alb = vec3(0.78, 0.74, 0.68); }
    else if (m < 6.5){ alb = vec3(0.13, 0.13, 0.16); }
    else if (m < 8.5 && m > 7.5){ alb = vec3(0.24, 0.24, 0.27); spec = 0.5; }
    else if (m < 9.5 && m > 8.5){ vec2 c = fract(p.xy * 22.0); float bt = step(0.3, c.x) * step(c.x, 0.7) * step(0.3, c.y) * step(c.y, 0.7) * step(0.55, h2(floor(p.xy * 22.0) + 3.0)); alb = vec3(0.14, 0.15, 0.2) + bt * mix(TEAL, GOLD, step(0.5, h2(floor(p.xy * 22.0)))) * 0.5; }
    else if (m < 7.5){ alb = vec3(0.12, 0.14, 0.24) + vec3(0.06) * smoothstep(0.02, 0.0, abs(fract(p.x * 10.0) - 0.5) - 0.46); spec = 0.4; }
    else {
      int k = int(m + 0.5) - 10;
      float l = uLv[k];
      if (k == 0) alb = upCol(l, vec3(0.72, 0.71, 0.75));
      else if (k == 1) alb = upCol(l, vec3(0.3, 0.3, 0.34));
      else if (k == 2){ alb = l < 0.5 ? vec3(0.32, 0.22, 0.1) : l < 1.5 ? vec3(0.16, 0.42, 0.42) : vec3(0.48, 0.42, 0.82); spec = 1.0; }
      else if (k == 3) alb = upCol(l, vec3(0.6));
      else if (k == 4) alb = upCol(l, vec3(0.55, 0.55, 0.6));
      else alb = upCol(l, vec3(0.62, 0.6, 0.56));
      if (float(k) == uHi) alb = mix(alb, LILAC * 1.4, (0.35 + 0.25 * sin(uTime * 5.0)));
      if (float(k) == uHi) alb += vec3(uFlash);
    }
    if (alb.x >= 0.0){
      float dif = max(dot(n, L), 0.0) * shadow(p + n * 0.003, L);
      float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
      float sp = pow(max(dot(reflect(rd, n), L), 0.0), 24.0);
      float fill = 0.5 + 0.5 * n.y;
      float ao = 0.0; for (int j = 1; j <= 5; j++){ float d = 0.025 * float(j); ao += (d - map(p + n * d).x) / d; }
      ao = clamp(1.0 - ao * 0.16, 0.0, 1.0);
      vec3 L2 = normalize(vec3(0.7, 0.4, 0.6));
      float back = max(dot(n, L2), 0.0);
      col = alb * ((0.07 + 0.09 * fill) * ao + 0.95 * dif + LILAC * 0.22 * back * ao) + LILAC * rim * 0.18 * step(2.5, m) + vec3(sp) * (0.15 + spec * 0.8) * step(2.5, m);
      vec2 c1 = p.xz - SUIT.xz, c2 = p.xz - ROVER.xz;
      col += vec3(0.95, 0.75, 0.55) * 0.12 * (exp(-dot(c1, c1) * 2.0) + exp(-dot(c2, c2) * 1.6)) * step(m, 1.5);
    }
    if (alb.x >= 0.0) col = mix(col, vec3(0.03, 0.03, 0.055), 1.0 - exp(-max(t - 6.0, 0.0) * 0.12));
  }
  col = pow(col, vec3(0.95));
  ivec2 ip = ivec2(mod(gl_FragCoord.xy, 4.0));
  float bd = (BAYER[ip.y * 4 + ip.x] + 0.5) / 16.0 - 0.5;
  float lv = mix(64.0, 14.0, 0.6);
  col = floor(col * lv + 0.5 + bd) / lv;
  outC = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
