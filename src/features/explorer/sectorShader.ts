/**
 * Terreno del sector boxwork visto desde el dron del explorador. Es el mismo
 * suelo que el del juego (raymarch de un campo de alturas: relieve suave,
 * crestas boxwork, Mount Sharp), pero con cámara libre. Sobre el suelo dibuja
 * la ruta de Curiosity (1 → 3), el desvío simulado (3 → 4), la zona excluida
 * (2), un brillo en la parada elegida y el pulso del escáner al llegar.
 *
 * El retro es el del home: canvas a baja resolución + dithering Bayer.
 */

export const sectorVertex = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const sectorFragment = /* glsl */ `
uniform vec2 uRes, uView; uniform vec3 uPos, uF, uR, uU, uC; // uC: cx, cy, foco
uniform float uDither, uTime, uSel, uPulse;
uniform vec2 uS[4];
const float PI = 3.14159265;
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
const vec3 VOID = vec3(.043,.047,.086), LILAC = vec3(.769,.749,.902), TEAL = vec3(.624,.796,.769), ROSE = vec3(.89,.663,.714);
float h2(vec2 p){ p = fract(p*vec2(.3183,.3679)+.1); p *= 17.; return fract(p.x*p.y*(p.x+p.y)); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.07+3.1; a*=.5; } return s; }
vec2 uvOf(vec2 p){ return vec2(p.x/1.875+.5, p.y/2.4); }
float elevS(vec2 p){ vec2 q = uvOf(p); return (.5*sin(q.x*4.1+q.y*2.3)+.3*sin(q.x*9.7-q.y*6.1)+.2*sin(q.y*13.+q.x*2.))*.075; }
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
float big(vec2 p){ float dm = length(vec2(p.x-20.,p.y-44.)); float rim = dm-60.;
  return 3.6*exp(-dm*dm/100.)+.9*exp(-dm*dm/600.)+1.8*exp(-rim*rim/50.); }
float H(vec2 p, float detail){ float h = elevS(p)+big(p)+.032*crest(p);
  if (detail > 0.) h += (n2(p*7.)-.5)*.018+(n2(p*26.)-.5)*.006+(fbm(p*.35)-.5)*.3*smoothstep(6.,20.,length(p-vec2(0.,1.)));
  return h; }
float seg(vec2 p, vec2 a, vec2 b, out float k){ vec2 pa = p-a, ba = b-a; k = clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*k); }
void main(){
  vec2 px = vec2(gl_FragCoord.x/uRes.x*uView.x, uView.y-gl_FragCoord.y/uRes.y*uView.y);
  vec3 rd = normalize(uF*uC.z + uR*(px.x-uC.x) - uU*(px.y-uC.y));
  vec3 ro = uPos;
  float t = .05, lt = t; bool hit = false;
  for (int i=0;i<260;i++){
    vec3 p = ro+rd*t; float d = p.y-H(p.xz,0.);
    if (d < 0.){ hit = true; break; }
    lt = t; t += clamp(d*.5, .002, .02+t*.03);
    if (t > 140. || p.y > 7.) break;
  }
  vec3 col;
  if (hit){
    float a = lt, b = t;
    for (int i=0;i<6;i++){ float m = .5*(a+b); vec3 p = ro+rd*m; if (p.y-H(p.xz,1.) < 0.) b = m; else a = m; }
    t = b; vec3 p = ro+rd*t;
    float e = .004*max(1.,t), hc = H(p.xz,1.);
    vec3 nn = normalize(vec3(hc-H(p.xz+vec2(e,0),1.), e, hc-H(p.xz+vec2(0,e),1.)));
    vec3 L = normalize(vec3(-.65,.42,.55));
    float lam = max(dot(nn,L),0.);
    float sh = 1., st = .02; vec3 sp = vec3(p.x,hc+.003,p.z);
    for (int i=0;i<18;i++){ vec3 q = sp+L*st; float d = q.y-H(q.xz,0.); sh = min(sh,clamp(10.*d/st,0.,1.)); st += .03+st*.15; if (st>3.) break; }
    float cr = crest(p.xz)*smoothstep(10.,2.,t);
    vec3 dark = vec3(.28,.14,.10), mid = vec3(.62,.32,.20), light = vec3(.86,.56,.38);
    vec3 alb = mix(dark,mid,smoothstep(.25,.75,fbm(p.xz*1.6)));
    alb *= .78+.4*n2(p.xz*11.);
    alb = mix(alb,light,cr*.8);
    // sombras de nubes que pasan
    float cloud = smoothstep(.45,.75,fbm(p.xz*.45+vec2(uTime*.018,uTime*.007)));
    col = alb*(.08+1.05*lam*(.25+.75*sh)*(1.-.35*cloud));
    col += LILAC*.02*nn.y;
    // ruta, desvío, zona excluida y parada elegida (dibujados sobre el suelo)
    float w = .0035*t+.003, k;
    float dr = seg(p.xz,uS[0],uS[2],k);
    col = mix(col, TEAL, smoothstep(w,w*.4,dr)*.95);
    col += TEAL*.10*exp(-dr*dr/(w*w*30.));
    float dd = seg(p.xz,uS[2],uS[3],k);
    float dash = step(.5,fract(k*length(uS[3]-uS[2])*14.));
    col = mix(col, LILAC, smoothstep(w,w*.4,dd)*dash*.95);
    float ex = length(p.xz-uS[1]);
    col = mix(col, col*vec3(1.05,.85,.95)+ROSE*.05, smoothstep(.26,.2,ex));
    float ang = atan(p.z-uS[1].y,p.x-uS[1].x);
    col = mix(col, ROSE, smoothstep(w,w*.3,abs(ex-.24))*step(.5,fract(ang*6./PI))*.9);
    if (uSel >= 0.){
      vec2 sp2 = uS[int(uSel)];
      float ds = length(p.xz-sp2);
      col += TEAL*.16*exp(-ds*ds/.004);
      float r = uPulse*.9;
      col += TEAL*.5*smoothstep(w*2.5,0.,abs(ds-r))*clamp(1.-uPulse,0.,1.);
    }
    float fog = 1.-exp(-max(t-1.5,0.)*.03);
    col = mix(col, vec3(.30,.17,.16), fog*.9);
  } else {
    col = mix(vec3(.27,.15,.15), VOID, pow(clamp(rd.y*4.+.1,0.,1.),.55));
    vec2 q0 = px-vec2(uView.x*.75, uView.y*.05); col += LILAC*.06*exp(-dot(q0,q0)/(uView.y*uView.y*.2));
    float s = h2(floor(px/1.5)+7.);
    if (s > .9975) col += vec3(.9)*(s-.9975)/.0025*clamp(rd.y*6.,0.,1.);
  }
  col = pow(col, vec3(.95));
  ivec2 ip = ivec2(mod(gl_FragCoord.xy,4.));
  float bd = (BAYER[ip.y*4+ip.x]+.5)/16.-.5;
  float lv = mix(64.,14.,uDither);
  col = floor(col*lv+.5+bd)/lv;
  gl_FragColor = vec4(clamp(col,0.,1.),1.);
}
`;
