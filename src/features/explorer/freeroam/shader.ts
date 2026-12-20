/*
 * Shaders del freeroam, en dos programas para que cargue rápido:
 *  - GLOBE_FS: Marte entero (liviano, se ve enseguida).
 *  - REGION_FS: Gale en heightfield con relieve e imágenes reales (pesado; se compila
 *    en segundo plano con KHR_parallel_shader_compile). El raymarch usa un tope uniforme
 *    (uSteps) para que ANGLE/D3D no desenrolle el bucle (en Windows eso puede tardar mucho).
 */
export const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;

export const GLOBE_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uFade, uDither; uniform int uSteps;
uniform mat3 uRot; uniform float uD, uTanG, uPxR, uGaleMark; uniform vec3 uGale;
const vec3 LILAC = vec3(.647,.620,.816), INK = vec3(.925,.918,.957), SAGE = vec3(.482,.663,.635);
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float sm(float a,float b,float x){ float t = clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec3 stars(vec2 fc){ vec2 g = floor(fc); float s = hash(g*.731+17.);
  return s > .9965 ? vec3(.55,.55,.7)*(.5+.5*hash(g+3.1)) : vec3(0.); }

vec3 dither(vec3 c, vec2 fc){ ivec2 ip = ivec2(mod(fc,4.)); float bd = (BAYER[ip.y*4+ip.x]+.5)/16.-.5;
  float lv = mix(64.,14.,uDither); return clamp(floor(c*lv+.5+bd)/lv, 0., 1.); }
// ---- globo (mismo Marte que el home)
float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++){ s += a*n3(p); p = p*2.03+vec3(1.7,9.2,3.1); a *= .5; } return s; }
float cr3(vec3 p){ vec3 i = floor(p), f = fract(p); float h = 0.;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec3 g = vec3(x,y,z); if (h3(i+g+3.3) > .55) continue;
    vec3 of = vec3(h3(i+g), h3(i+g+11.3), h3(i+g+27.1)); float r = .12+.28*h3(i+g+5.7); float d = length(g+of-f)/r;
    if (d < 1.) h += -.7*(1.-d*d)+.9*sm(.72,1.,d); else if (d < 1.4) h += .25*(1.4-d)/.4; }
  return h; }
vec3 globe(vec2 uv, vec2 fc){
  vec3 ro = vec3(0,0,uD), rd = normalize(vec3(uv.x*uTanG*uRes.x/uRes.y, uv.y*uTanG, -1.));
  float b = dot(ro,rd), c = dot(ro,ro)-1., disc = b*b-c;
  vec3 L = normalize(vec3(-.55,.4,.75));
  if (disc < 0.){
    vec3 cp = ro - rd*b; float r = length(cp);
    float lit = clamp(dot(normalize(cp.xy), L.xy)*.6+.55, 0., 1.);
    return stars(fc) + mix(LILAC, vec3(.85,.48,.34), lit)*exp(-(r-1.)*26.)*.55 + LILAC*exp(-(r-1.)*5.)*.05;
  }
  vec3 P = ro + rd*(-b-sqrt(disc)); vec3 n = normalize(P); vec3 q = uRot*n;
  float h = fbm3(q*2.4)*.55 + cr3(q*5.)*.10 + cr3(q*12.)*.05 + fbm3(q*18.)*.12 + fbm3(q*60.)*.04;
  float gd = acos(clamp(dot(q,uGale),-1.,1.)); float gk = gd/.03;
  if (gk < 1.4) h += gk < 1. ? -.55*(1.-gk*gk)+.7*sm(.75,1.,gk)+.45*exp(-gk*gk*18.) : .15*(1.4-gk)/.4;
  float alb = sm(.32,.72, fbm3(q*1.3+vec3(4.)));
  vec3 base = mix(vec3(.26,.13,.09), vec3(.66,.34,.21), alb);
  base = mix(base, vec3(.86,.56,.38), sm(.55,.85,h)*.6);
  base *= .82+.35*fbm3(q*30.);
  base = mix(base, vec3(.92,.88,.86), sm(.94,.975, q.y+fbm3(q*6.)*.05));
  vec2 g = vec2(dFdx(h), dFdy(h))*uPxR*.016; g /= max(1., length(g)*1.4); g *= sm(0.,.2,n.z);
  vec3 nn = normalize(n - vec3(g,0.));
  float lam = max(dot(nn,L),0.), term = sm(-.05,.35, dot(n,L));
  vec3 col = base*(.06+1.05*lam)*(.25+.75*term);
  float rim = 1.-max(dot(n, -rd),0.);
  col += vec3(.85,.45,.32)*pow(rim,3.)*.45*(.3+.7*term) + LILAC*pow(rim,5.)*.25;
  col += INK*exp(-pow((gd-.034)/.0016,2.))*.8*uGaleMark;
  return col;
}

void main(){ vec2 fc = gl_FragCoord.xy; o = vec4(dither(globe(fc/uRes*2.-1., fc), fc), 1.); }`;

export const REGION_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uFade, uDither; uniform int uSteps;
uniform vec3 uRo, uFw, uRt, uUp; uniform float uTan, uDist, uRelief, uGeo;
uniform float uProf[33];
uniform sampler2D uCtx, uHi, uPatch;
uniform vec4 uCtxB, uHiB, uPB[13];
uniform float uReal;
// imágenes reales: b = (x0, x1, y0, y1) en km; fila 0 = norte
const vec3 LILAC = vec3(.647,.620,.816), INK = vec3(.925,.918,.957), SAGE = vec3(.482,.663,.635);
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float sm(float a,float b,float x){ float t = clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float edgeW(vec2 g, vec4 b, float f){ vec2 uv = vec2((g.x-b.x)/(b.y-b.x), (b.w-g.y)/(b.w-b.z));
  vec2 e = min(uv, 1.-uv); return smoothstep(0., f, min(e.x, e.y)); }
vec2 uvOf(vec2 g, vec4 b){ return vec2((g.x-b.x)/(b.y-b.x), (b.w-g.y)/(b.w-b.z)); }
vec4 realColor(vec2 g){
  float wc = edgeW(g, uCtxB, .12);
  vec3 c = vec3(0.); float w = 0.;
  if (wc > 0.){ float l = texture(uCtx, uvOf(g, uCtxB)).r; if (l > .012){ c = texture(uCtx, uvOf(g, uCtxB)).rgb; w = wc; } }
  float wh = edgeW(g, uHiB, .006);
  if (wh > 0.){ vec3 s = texture(uHi, uvOf(g, uHiB)).rgb; float l = dot(s, vec3(.3,.5,.2));
    if (l > .012){ float k = wh*smoothstep(.012,.05,l); c = mix(c, s, k); w = max(w, k); } }
  for (int i = 0; i < 13; i++){ vec4 b = uPB[i]; if (g.x < b.x || g.x > b.y || g.y < b.z || g.y > b.w) continue;
    float wp = edgeW(g, b, .12); vec2 uv = uvOf(g, b); uv = (uv + vec2(float(i%4), float(i/4)))/4.;
    vec3 s = texture(uPatch, uv).rgb; float l = dot(s, vec3(.3,.5,.2));
    if (l > .012){ c = mix(c, s, wp); w = max(w, wp); } }
  return vec4(c, w); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f);
  float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y); }
float fbm4(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a*vnoise(p); p = p*2.03+vec2(1.7,9.2); a *= .5; } return s; }
float prof(float r){ float k = clamp(r/.05,0.,31.999); int i = int(k); return mix(uProf[i], uProf[i+1], k-float(i)); }
float crat(vec2 p){ vec2 i = floor(p), f = fract(p); float h = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x,y), c = i+g;
    if (hash(c+3.3) > .35) continue;
    vec2 off = vec2(hash(c), hash(c+11.3)); float r = .15+.3*hash(c+5.7);
    float d = length(g+off-f)/r;
    if (d < 1.) h += -.6*(1.-d*d)+.8*sm(.7,1.,d); else if (d < 1.5) h += .8*(1.-sm(1.,1.5,d)); }
  return h; }
uniform highp sampler2D uDem; uniform vec4 uDemB; uniform vec2 uDemN; uniform float uDemOn;
float gDemW = 0.;
vec2 demTex(ivec2 i){ vec3 t = floor(texelFetch(uDem, i, 0).rgb*255.+.5); return vec2(((t.r*256.+t.g)/10.-5000.)/1000., t.b/255.); }
vec2 dem(vec2 p){ // relieve real HiRISE: (alto km, peso)
  if (uDemOn < .5) return vec2(0.);
  vec2 f = vec2((p.x-uDemB.x)/(uDemB.y-uDemB.x), (uDemB.w-p.y)/(uDemB.w-uDemB.z))*uDemN - .5;
  if (f.x < 0. || f.y < 0. || f.x > uDemN.x-1.001 || f.y > uDemN.y-1.001) return vec2(0.);
  ivec2 i = ivec2(floor(f)); vec2 u = fract(f);
  vec2 a = demTex(i), b = demTex(i+ivec2(1,0)), c = demTex(i+ivec2(0,1)), d = demTex(i+ivec2(1,1));
  if (min(min(a.y,b.y),min(c.y,d.y)) <= 0.) return vec2(0.);
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y); }
float elevKm(vec2 p){
  float d = length(p)/77.;
  float base = d < 1. ? -4.52 + 2.92*sm(.84,1.,d) : -2.6 + exp(-(d-1.)*7.);
  float far = sm(8.,30., length(p-vec2(-24.,40.)));
  float n = fbm4(p/14.);
  float r = length((p-vec2(3.,15.))/vec2(45.,26.)) + (n-.5)*.22*far;
  float m = prof(r), k = .2, hh = clamp(.5+.5*(m-base)/k,0.,1.);
  float h = mix(base,m,hh) + k*hh*(1.-hh);
  h += (n-.5)*.10 + (fbm4(p/3.5+7.)-.5)*.05*(.3+.7*far);
  h += crat(p/6.)*.04*(.4+.6*far);
  vec2 dm = dem(p); gDemW = dm.y;
  return mix(h, dm.x, dm.y); }
// detalle que solo se ve de cerca (no cambia la altura de la ruta)
float detail(vec2 p){
  float h = (fbm4(p*1.3)-.5)*.022 + (vnoise(p*9.)-.5)*.004;
  float bw = sm(3.,.8, length(p-vec2(-24.2,35.4)));
  if (bw > 0.){ float v = vnoise(p*18.); h += (1.-sm(0.,.06,abs(v-.5)))*.0015*bw; }
  return h; }
float Yat(vec2 xz, bool det){ vec2 p = vec2(xz.x, -xz.y); float h = elevKm(p); if (det) h += detail(p)*(1.-gDemW); return (h + 4.6)*3.; }

vec3 stars(vec2 fc){ vec2 g = floor(fc); float s = hash(g*.731+17.);
  return s > .9965 ? vec3(.55,.55,.7)*(.5+.5*hash(g+3.1)) : vec3(0.); }

vec3 dither(vec3 c, vec2 fc){ ivec2 ip = ivec2(mod(fc,4.)); float bd = (BAYER[ip.y*4+ip.x]+.5)/16.-.5;
  float lv = mix(64.,14.,uDither); return clamp(floor(c*lv+.5+bd)/lv, 0., 1.); }
// ---- región (Gale): heightfield con raymarch
vec3 hyps(float e){ float t = clamp((e+4.6)/5.6, 0., 1.);
  vec3 a = vec3(.18,.23,.36), b = vec3(.37,.56,.58), c = vec3(.73,.65,.49), d = vec3(.91,.89,.93);
  return t < .33 ? mix(a,b,t/.33) : t < .7 ? mix(b,c,(t-.33)/.37) : mix(c,d,(t-.7)/.3); }
vec3 unit(float e){
  return e < -4.46 ? vec3(.56,.51,.44) : e < -4.26 ? vec3(.44,.64,.61) : e < -4.12 ? vec3(.85,.60,.66)
       : e < -3.98 ? vec3(.66,.77,.56) : e < -3.0 ? vec3(.65,.62,.82) : vec3(.34,.33,.42); }
vec3 region(vec2 uv, vec2 fc){
  vec3 rd = normalize(uFw + uv.x*uTan*uRes.x/uRes.y*uRt + uv.y*uTan*uUp);
  vec3 ro = uRo;
  bool det = uDist < 40.;
  float top = 18.5, t = 0., tmax = uDist*10. + 400.;
  vec3 sky = stars(fc) + LILAC*.10*exp(-max(rd.y,0.)*14.) + vec3(.06,.05,.09)*(1.-sm(0.,.4,rd.y));
  if (ro.y > top){ if (rd.y >= 0.) return sky; t = (ro.y-top)/(-rd.y); }
  bool hit = false;
  for (int i = 0; i < uSteps; i++){
    vec3 p = ro + rd*t; float dh = p.y - Yat(p.xz, det);
    if (dh < .0007*t){ hit = true; break; }
    t += max(dh*.5, .0012*t + .002);
    if (t > tmax || (p.y > top && rd.y > 0.)) break;
  }
  if (!hit) return sky;
  // refinamiento
  float a = t*.9, bb = t;
  for (int i = 0; i < 5; i++){ float m = .5*(a+bb); vec3 p = ro+rd*m; if (p.y - Yat(p.xz,det) < 0.) bb = m; else a = m; }
  t = bb; vec3 p = ro + rd*t;
  float e = max(.0016*t, .004);
  vec3 n = normalize(vec3(Yat(p.xz-vec2(e,0),det)-Yat(p.xz+vec2(e,0),det), 2.*e, Yat(p.xz-vec2(0,e),det)-Yat(p.xz+vec2(0,e),det)));
  vec2 g = vec2(p.x, -p.z); float elev = p.y/3. - 4.6;
  float dC = length(g)/77.;
  float alb = fbm4(g/9.+4.)*.6 + fbm4(g/40.+2.)*.4;
  vec3 col = mix(vec3(.42,.22,.14), vec3(.66,.38,.24), sm(.3,.72,alb));
  float rr = length((g-vec2(3.,15.))/vec2(45.,26.));
  float mound = 1.-sm(1.0,1.3,rr);
  col = mix(col, col*(.95+.06*sin(elev*40.+alb*4.)), mound);            // capas de la montaña
  col = mix(col, vec3(.78,.55,.40), sm(-4.,-.5,elev)*.5);              // partes altas más claras
  float dune = sm(.08,.02, abs(rr-1.19)) * sm(-14.,-20.,g.x) * sm(31.,37.,g.y) * sm(49.,44.,g.y) * sm(.4,.6, vnoise(g*.5));
  col = mix(col, vec3(.15,.11,.10), dune*.75);                            // dunas de Bagnold
  col *= .9 + .2*vnoise(g*3.);
  vec3 sun = normalize(vec3(-.55,.62,-.5));
  float lam = max(dot(n,sun),0.);
  float sl = 1.-n.y;
  vec3 c = col*(.16 + 1.05*lam) - sl*.05;
  if (uReal > 0.){ vec4 rc = realColor(g); c = mix(c, rc.rgb*(.62 + .55*lam), rc.a*uReal); }
  c += LILAC*.05*(1.-lam);
  if (uRelief > 0.) c = mix(c, hyps(elev)*(.35+.8*lam), .62*uRelief);
  if (uGeo > 0.) c = mix(c, unit(elev)*(.35+.8*lam), .62*uGeo*(1.-sm(.82,.9,dC)));
  float fog = 1.-exp(-t/(uDist*5.+40.));
  c = mix(c, vec3(.16,.12,.17), fog*.65);
  float nod = sm(150.,230., length(g));                                     // sin datos: niebla lila
  c = mix(c, vec3(.10,.095,.16) + LILAC*.04*vnoise(g*.05), nod);
  return c;
}

void main(){ vec2 fc = gl_FragCoord.xy; o = vec4(dither(region(fc/uRes*2.-1., fc), fc), uFade); }`;
