// @ts-nocheck -- motor imperativo portado tal cual del boceto (canvas WebGL2 + marcadores HTML).
import ROUTE_DATA from "~/data/curiosity_route.json";
import REAL_META from "./realMeta.json";
import { GLOBE_FS, REGION_FS, VS } from "./shader";
import { MARKUP } from "./markup";

export type FreeroamOptions = { reduceMotion: boolean; onBack: () => void; onSector: () => void; start?: 'globe' | 'route' };

/** Monta el explorador en `root` y devuelve la función que lo desmonta. */
export function createFreeroam(root: HTMLElement, opts: FreeroamOptions): () => void {
root.innerHTML = MARKUP;
const DATA = ROUTE_DATA;
const PHOTOS = Object.fromEntries(ROUTE_DATA.stops.map(s => [s.id, `/imagenes/freeroam/${s.id}.jpg`]));
const ROUTE = DATA.route; // [x este km, y norte km, elev m, sol, km recorridos]
const STOPS = DATA.stops, TODAY = DATA.today;
const $ = id => root.querySelector('#' + id);
const frEl = root.querySelector('.fr');
const ac = new AbortController(), sig = {signal: ac.signal};
let raf = 0;
const reduce = opts.reduceMotion;
const PIXEL = 2.5, E = 3, BASE = 4.6, MARS_R = 3390;
const D2R = Math.PI / 180;
const GALE = {lat: -5.4, lon: 137.8};
const MONTHS = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const fmtDate = sol => { const d = new Date(Date.UTC(2012,7,6,5,17) + sol*88775244); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const nf = new Intl.NumberFormat('es-AR');
const fmtM = m => (m < 0 ? '−' : '+') + nf.format(Math.abs(m)) + ' m';
const fmtKm = k => nf.format(Math.round(k*10)/10) + ' km';

// Perfil de Mount Sharp (alto real en km según la distancia elíptica al centro);
// el tramo 0,9–1,4 sale de las alturas medidas de la ruta de Curiosity.
const PROF = [.9,.88,.8,.68,.5,.28,.05,-.2,-.45,-.72,-1,-1.3,-1.62,-1.95,-2.3,-2.65,-2.98,-3.25,-3.45,-3.6,-3.75,-3.96,-4.14,-4.29,-4.41,-4.46,-4.49,-4.51,-4.52,-4.52,-4.52,-4.52,-4.52];

// ---- terreno compartido JS/GLSL (alto real en km; p = este, norte en km)
const fract = x => x - Math.floor(x);
function hash(x, y){ let a = fract(x*.1031), b = fract(y*.1031), c = fract(x*.1031);
  const d = a*(b+33.33) + b*(c+33.33) + c*(a+33.33); a += d; b += d; c += d; return fract((a+b)*c); }
function vnoise(x, y){ const ix = Math.floor(x), iy = Math.floor(y), fx = x-ix, fy = y-iy;
  const ux = fx*fx*(3-2*fx), uy = fy*fy*(3-2*fy);
  const a = hash(ix,iy), b = hash(ix+1,iy), c = hash(ix,iy+1), d = hash(ix+1,iy+1);
  return (a + (b-a)*ux) + ((c + (d-c)*ux) - (a + (b-a)*ux))*uy; }
function fbm4(x, y){ let s = 0, a = .5; for (let i = 0; i < 4; i++){ s += a*vnoise(x,y); x = x*2.03+1.7; y = y*2.03+9.2; a *= .5; } return s; }
function prof(r){ const k = Math.min(Math.max(r/.05, 0), 31.999), i = Math.floor(k); return PROF[i] + (PROF[i+1]-PROF[i])*(k-i); }
function crat(x, y){ const ix = Math.floor(x), iy = Math.floor(y), fx = x-ix, fy = y-iy; let h = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++){ const cx = ix+i, cy = iy+j;
    if (hash(cx+3.3, cy+3.3) > .35) continue;
    const ox = hash(cx,cy), oy = hash(cx+11.3, cy+11.3), r = .15+.3*hash(cx+5.7, cy+5.7);
    const d = Math.hypot(i+ox-fx, j+oy-fy)/r;
    if (d < 1) h += -.6*(1-d*d) + .8*smooth(.7,1,d); else if (d < 1.5) h += .8*(1-smooth(1,1.5,d)); }
  return h; }
function smooth(a, b, x){ const t = Math.min(Math.max((x-a)/(b-a),0),1); return t*t*(3-2*t); }
function elevKm(x, y){
  const d = Math.hypot(x,y)/77;
  const base = d < 1 ? -4.52 + 2.92*smooth(.84,1,d) : -2.6 + Math.exp(-(d-1)*7);
  const far = smooth(8, 30, Math.hypot(x+24, y-40));
  const n = fbm4(x/14, y/14);
  const r = Math.hypot((x-3)/45, (y-15)/26) + (n-.5)*.22*far;
  const m = prof(r), k = .2, hh = Math.min(Math.max(.5+.5*(m-base)/k,0),1);
  let h = base + (m-base)*hh + k*hh*(1-hh);
  h += (n-.5)*.10 + (fbm4(x/3.5+7, y/3.5+7)-.5)*.05*(.3+.7*far);
  h += crat(x/6, y/6)*.04*(.4+.6*far);
  const dm = demJS(x, y); if (dm) h += (dm[0]-h)*dm[1];
  return h;
}
// relieve real (HiRISE DTM a 10 m): se llena al cargar real/dem.png
let DEM = null;
function demJS(x, y){
  if (!DEM || !S.layers.real) return null;
  const b = DEM.b, fx = (x-b.x0)/(b.x1-b.x0)*DEM.w - .5, fy = (b.y1-y)/(b.y1-b.y0)*DEM.h - .5;
  if (fx < 0 || fy < 0 || fx > DEM.w-1.001 || fy > DEM.h-1.001) return null;
  const ix = Math.floor(fx), iy = Math.floor(fy), ux = fx-ix, uy = fy-iy, k = iy*DEM.w+ix;
  const ws = [DEM.wt[k], DEM.wt[k+1], DEM.wt[k+DEM.w], DEM.wt[k+DEM.w+1]];
  if (Math.min(...ws) <= 0) return null;
  const hs = [DEM.ht[k], DEM.ht[k+1], DEM.ht[k+DEM.w], DEM.ht[k+DEM.w+1]];
  const bl = a => (a[0] + (a[1]-a[0])*ux)*(1-uy) + (a[2] + (a[3]-a[2])*ux)*uy;
  return [bl(hs), bl(ws)];
}
const worldY = (x, y) => (elevKm(x,y) + BASE)*E;

// ---- shaders



// ---- WebGL
const cv = $('gl'), gl = cv.getContext('webgl2', {antialias:false});
if (!gl) return () => {};
// Dos programas: el globo compila enseguida; el terreno (pesado) en segundo plano.
const par = gl.getExtension('KHR_parallel_shader_compile');
function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
function program(fs){ const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; }
const pG = program(GLOBE_FS);
if (!gl.getProgramParameter(pG, gl.LINK_STATUS)){ console.error(gl.getProgramInfoLog(pG)); return () => {}; }
let pR = null, regionReady = false, regionFailed = false, regionStarted = false;
const regionWaiters = [];
function startRegion(){ if (regionStarted) return; regionStarted = true; pR = program(REGION_FS); }
function pollRegion(){
  if (!pR || regionReady || regionFailed) return;
  if (par && !gl.getProgramParameter(pR, par.COMPLETION_STATUS_KHR)) return;
  if (!gl.getProgramParameter(pR, gl.LINK_STATUS)){ regionFailed = true; console.error(gl.getProgramInfoLog(pR)); regionWaiters.splice(0).forEach(f => f()); return; }
  regionReady = true; LOC.set(pR, {});
  for (const k in VALS) applyUni(pR, k);
  regionWaiters.splice(0).forEach(f => f()); dirty = true;
}
const whenRegion = () => regionReady ? Promise.resolve() : new Promise(r => regionWaiters.push(r));
// Uniforms: se guardan y se aplican a cada programa listo (el del terreno puede llegar después).
const LOC = new Map([[pG, {}]]), VALS = {};
function loc(p, n){ const m = LOC.get(p); if (!(n in m)) m[n] = gl.getUniformLocation(p, n); return m[n]; }
function applyUni(p, n){ const l = loc(p, n); if (!l) return; const [fn, args] = VALS[n]; gl.useProgram(p); gl[fn](l, ...args); }
function uni(fn, n, ...args){ VALS[n] = [fn, args]; for (const p of LOC.keys()) applyUni(p, n); }
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
uni('uniform1fv', 'uProf', new Float32Array(PROF));
uni('uniform1f', 'uDither', .6);
uni('uniform1i', 'uSteps', 220);

const ov = $('ov'), ctx = ov.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize(){
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.round(W/PIXEL)); cv.height = Math.max(1, Math.round(H/PIXEL));
  ov.width = W*DPR; ov.height = H*DPR; dirty = true;
}
window.addEventListener('resize', resize, sig);

// ---- estado de cámara
const TAN = Math.tan(22*D2R);
const HAND = 950;                  // km de altura donde el globo pasa a la región
const DHAND = 1 + HAND/MARS_R;
const S = {
  mode: 'globe', fade: 0,
  g: {lat: 8, lon: 120, D: 3.1},
  r: {tx: 0, ty: 0, dist: HAND, yaw: 0, tilt: 0},
  sol: TODAY.sol, sel: null, busy: false,
  layers: {route: 1, stops: 1, names: 1, real: 1, relief: 0, geo: 0},
};
let dirty = true;
const galeVec = ll(GALE.lat, GALE.lon);
function ll(lat, lon){ lat *= D2R; lon *= D2R; return [Math.cos(lat)*Math.sin(lon), Math.sin(lat), Math.cos(lat)*Math.cos(lon)]; }
function rotM(lat, lon){ // vista → planeta: rotY(lon)·rotX(-lat)
  const a = -lat*D2R, b = lon*D2R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  // rotX(a): [1,0,0; 0,ca,-sa; 0,sa,ca], rotY(b): [cb,0,sb; 0,1,0; -sb,0,cb]
  const m = [cb, sb*sa, sb*ca,  0, ca, -sa,  -sb, cb*sa, cb*ca]; // filas
  return m;
}
const colMajor = m => new Float32Array([m[0],m[3],m[6], m[1],m[4],m[7], m[2],m[5],m[8]]);

const PITCH = [[0,.42],[Math.log(4),.6],[Math.log(30),.86],[Math.log(240),1.18],[Math.log(HAND),1.5]];
function pitchFor(dist){ const l = Math.log(dist);
  if (l <= PITCH[0][0]) return PITCH[0][1];
  for (let i = 1; i < PITCH.length; i++) if (l <= PITCH[i][0]){ const [a,pa] = PITCH[i-1], [b,pb] = PITCH[i]; return pa + (pb-pa)*(l-a)/(b-a); }
  return PITCH[PITCH.length-1][1]; }
let cam = null;
function regionCam(){
  const r = S.r, pitch = Math.min(1.54, Math.max(.22, pitchFor(r.dist) + r.tilt));
  const T = [r.tx, worldY(r.tx, r.ty), -r.ty];
  const cp = Math.cos(pitch);
  const ro = [T[0] + r.dist*cp*Math.sin(r.yaw), T[1] + r.dist*Math.sin(pitch), T[2] + r.dist*cp*Math.cos(r.yaw)];
  const gy = worldY(ro[0], -ro[2]) + .25; if (ro[1] < gy) ro[1] = gy;
  const fw = norm(sub(T, ro)), rt = norm(cross(fw, [0,1,0])), up = cross(rt, fw);
  return {ro, fw, rt, up, T, pitch};
}
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
function project(P){ // mundo región → px CSS
  const v = sub(P, cam.ro), z = dot(v, cam.fw); if (z <= .01) return null;
  const sx = dot(v, cam.rt)/(z*TAN*W/H), sy = dot(v, cam.up)/(z*TAN);
  return [(sx*.5+.5)*W, (.5-sy*.5)*H, z];
}
let routeW = ROUTE.map(p => [p[0], worldY(p[0], p[1]) + .015, -p[1]]);
let stopW = STOPS.map(s => [s.x, worldY(s.x, s.y) + .015, -s.y]);

// ---- animaciones
const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
let anim = null;
function animate(dur, step){ return new Promise(res => { if (reduce) dur = 0; anim = {t0: performance.now(), dur, step, res}; if (!dur){ step(1); anim = null; res(); } }); }
function lerpAng(a, b, t){ let d = ((b-a+540)%360)-180; return a + d*t; }
function flyGlobe(to, dur = 1200){ const f = {...S.g};
  return animate(dur, k => { S.g.lat = f.lat + (to.lat-f.lat)*k; S.g.lon = lerpAng(f.lon, to.lon, k); S.g.D = Math.exp(Math.log(f.D) + (Math.log(to.D)-Math.log(f.D))*k); }); }
function flyRegion(to, dur = 1400){ const f = {...S.r}; to = {...f, ...to};
  let dy = ((to.yaw - f.yaw + Math.PI*3) % (Math.PI*2)) - Math.PI;
  return animate(dur, k => { const r = S.r; r.tx = f.tx + (to.tx-f.tx)*k; r.ty = f.ty + (to.ty-f.ty)*k;
    r.dist = Math.exp(Math.log(f.dist) + (Math.log(to.dist)-Math.log(f.dist))*k); r.yaw = f.yaw + dy*k; r.tilt = f.tilt + (to.tilt-f.tilt)*k; }); }
function fadeTo(v, dur = 700){ const f = S.fade; return animate(dur, k => S.fade = f + (v-f)*k); }

const LEVELS = {
  gale: {tx: 2, ty: 6, dist: 230, yaw: 0, tilt: 0},
  route: {tx: -23.4, ty: 41, dist: 24, yaw: .35, tilt: 0},
};
async function enterRegion(level = 'gale'){
  if (S.busy) return; S.busy = true; closePanel();
  if (S.mode === 'globe'){
    startRegion();
    const waiting = !regionReady;
    if (waiting) setLoading(true);
    await Promise.all([flyGlobe({lat: GALE.lat, lon: GALE.lon, D: DHAND}, 1500), whenRegion()]);
    if (waiting) setLoading(false);
    S.mode = 'region'; Object.assign(S.r, {tx: 0, ty: 0, dist: HAND*.999, yaw: 0, tilt: 0});
    await fadeTo(1, 700);
  }
  await flyRegion(LEVELS[level], level === 'route' ? 1800 : 1400);
  S.busy = false; ui();
}
async function exitToGlobe(){
  if (S.busy || S.mode === 'globe') return; S.busy = true; closePanel(); stopPlay();
  await flyRegion({tx: 0, ty: 0, dist: HAND*.999, yaw: 0, tilt: 0}, 1100);
  await fadeTo(0, 600); S.mode = 'globe'; ui();
  await flyGlobe({lat: GALE.lat + 4, lon: GALE.lon - 8, D: 2.6}, 1100);
  S.busy = false; ui();
}

// ---- marcadores HTML
const marks = $('marks');
function mk(cls, html, tag = 'div'){ const e = document.createElement(tag); e.className = 'm ' + cls; e.innerHTML = html; marks.appendChild(e); return e; }
const galeBtn = mk('go', '<span>Cráter Gale</span>', 'button');
galeBtn.addEventListener('click', () => enterRegion('gale'));
const routeBtn = mk('go', '<i></i><span>Ruta de Curiosity</span>', 'button');
routeBtn.addEventListener('click', () => { if (!S.busy){ S.busy = true; flyRegion(LEVELS.route, 1600).then(() => { S.busy = false; ui(); }); } });
const NAMES = [
  {t: 'Mount Sharp', s: 'Aeolis Mons · 5,5 km de alto', x: 3, y: 15, big: 1, min: 40},
  {t: 'Aeolis Palus', x: -18, y: 56, min: 40},
  {t: 'Borde del cráter', x: 52, y: -50, min: 60},
  {t: 'Dunas de Bagnold', x: -30.5, y: 41.2, min: 4, max: 40},
  {t: 'Gediz Vallis', x: -22.2, y: 35.6, min: 2, max: 18},
];
NAMES.forEach(n => { n.el = mk('name' + (n.big ? ' big' : ''), n.t); n.w = [n.x, worldY(n.x, n.y) + (n.big ? 1.5 : .05), -n.y]; });
const stopEls = STOPS.map((s, i) => {
  const b = mk('stop', `${s.n}<span class="tag">${s.name}</span>`, 'button');
  b.setAttribute('aria-label', `Parada ${s.n}: ${s.name}`); b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => openStop(i));
  return b;
});
const todayEl = mk('today', `<span>Hoy · sol ${nf.format(TODAY.sol)}</span>`);
let todayW = [TODAY.x, worldY(TODAY.x, TODAY.y) + .015, -TODAY.y];
function place(el, p, show){
  if (!show || !p || p[0] < -60 || p[0] > W+60 || p[1] < -40 || p[1] > H+40){ el.style.display = 'none'; return; }
  el.style.display = ''; el.style.transform = `translate(${p[0]}px,${p[1]}px)` + (el.classList.contains('stop') || el.classList.contains('name') || el.classList.contains('go') ? ' translate(-50%,-50%)' : '');
}

// ---- overlay: ruta + rover + escala
let projRoute = [];
function drawOverlay(){
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  projRoute = [];
  const vis = S.mode === 'region' ? Math.min(1, Math.max(0, (S.fade - .5)*2)) : 0;
  if (!vis || !S.layers.route) return;
  ctx.globalAlpha = vis;
  const pts = routeW.map(project); projRoute = pts;
  const far = S.r.dist > 70;
  const lw = far ? 1.5 : 2.25;
  let cut = ROUTE.findIndex(p => p[3] > S.sol); if (cut < 0) cut = ROUTE.length;
  const path = (a, b) => { ctx.beginPath(); let on = false; for (let i = a; i < b; i++){ const p = pts[i]; if (!p){ on = false; continue; } if (on) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); on = true; } } };
  ctx.lineJoin = ctx.lineCap = 'round';
  // tramo que falta (después del sol elegido)
  if (cut < ROUTE.length){ path(Math.max(0, cut-1), ROUTE.length); ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(196,191,230,.55)'; ctx.lineWidth = 1.25; ctx.stroke(); ctx.setLineDash([]); }
  // tramo recorrido
  path(0, cut); ctx.strokeStyle = 'rgba(11,12,22,.7)'; ctx.lineWidth = lw + 2.5; ctx.stroke();
  ctx.strokeStyle = '#9FCBC4'; ctx.lineWidth = lw; ctx.stroke();
  // rover en el sol elegido
  const rp = pts[Math.max(0, cut-1)];
  if (rp && !far){ ctx.fillStyle = '#0B0C16'; ctx.beginPath(); ctx.arc(rp[0], rp[1], 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ECEAF4'; ctx.beginPath(); ctx.arc(rp[0], rp[1], 4, 0, 7); ctx.fill(); }
  if (hoverIdx >= 0 && pts[hoverIdx]){ const p = pts[hoverIdx]; ctx.strokeStyle = '#ECEAF4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function updateScale(){
  if (S.mode !== 'region' || S.fade < 1){ $('scale').hidden = true; return; }
  const pxPerKm = H/(2*TAN*Math.hypot(...sub(cam.T, cam.ro)));
  const want = 110/pxPerKm, pow = Math.pow(10, Math.floor(Math.log10(want)));
  const nice = [1,2,5,10].map(m => m*pow).filter(v => v <= want).pop() || pow;
  $('scale').hidden = false; $('scaleBar').style.width = (nice*pxPerKm) + 'px';
  $('scaleTxt').textContent = nice >= 1 ? `${nf.format(nice)} km` : `${nf.format(Math.round(nice*1000))} m`;
}

// ---- render
let last = performance.now();
function frame(now){
  raf = requestAnimationFrame(frame);
  if (anim){ const k = Math.min(1, (now-anim.t0)/anim.dur); anim.step(ease(k)); dirty = true; if (k >= 1){ const a = anim; anim = null; a.res(); } }
  if (playing) stepPlay(now - last);
  last = now;
  pollRegion();
  if (!dirty) return; dirty = false;
  gl.viewport(0, 0, cv.width, cv.height);
  uni('uniform2f', 'uRes', cv.width, cv.height);
  uni('uniform1f', 'uFade', S.fade);
  // globo
  const g = S.g, tanG = TAN;
  uni('uniformMatrix3fv', 'uRot', false, colMajor(rotM(g.lat, g.lon)));
  uni('uniform1f', 'uD', g.D); uni('uniform1f', 'uTanG', tanG);
  uni('uniform1f', 'uPxR', (cv.height/2)/(Math.sqrt(g.D*g.D-1)*tanG));
  uni('uniform3fv', 'uGale', galeVec); uni('uniform1f', 'uGaleMark', S.layers.names ? Math.min(1, Math.max(0, (g.D-1.35)/.6)) : 0);
  // región
  cam = regionCam();
  uni('uniform3fv', 'uRo', cam.ro); uni('uniform3fv', 'uFw', cam.fw); uni('uniform3fv', 'uRt', cam.rt); uni('uniform3fv', 'uUp', cam.up);
  uni('uniform1f', 'uTan', TAN); uni('uniform1f', 'uDist', S.r.dist);
  const rv = S.layers.real && texReady ? Math.min(1, Math.max(0, (70 - S.r.dist)/45)) : 0;
  uni('uniform1f', 'uReal', rv); uni('uniform1f', 'uDemOn', DEM && S.layers.real ? 1 : 0);
  $('credit').hidden = !(rv > .3 && S.mode === 'region' && S.fade > .9);
  uni('uniform1f', 'uRelief', S.layers.relief); uni('uniform1f', 'uGeo', S.layers.geo);
  if (S.fade < 1 || !regionReady){ gl.useProgram(pG); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  if (S.fade > 0 && regionReady){
    if (S.fade < 1){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    gl.useProgram(pR); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  }
  drawOverlay(); updateMarks(); updateScale();
}
function updateMarks(){
  const inG = S.mode === 'globe' && S.fade < .5;
  // Gale en el globo
  let gp = null;
  if (inG){ const m = rotM(S.g.lat, S.g.lon); const v = [m[0]*galeVec[0]+m[3]*galeVec[1]+m[6]*galeVec[2], m[1]*galeVec[0]+m[4]*galeVec[1]+m[7]*galeVec[2], m[2]*galeVec[0]+m[5]*galeVec[1]+m[8]*galeVec[2]];
    if (v[2] > 1/S.g.D + .05){ const dz = S.g.D - v[2]; gp = [(v[0]/dz/(TAN*W/H)*.5+.5)*W + 0, (.5 - v[1]/dz/TAN*.5)*H]; } }
  place(galeBtn, gp && [gp[0] + 0, gp[1]], inG && !S.busy && S.layers.names);
  if (gp) galeBtn.style.transform += ' translate(calc(50% + 14px),0)';
  const inR = S.mode === 'region' && S.fade > .9 && cam;
  const d = S.r.dist;
  // ruta (botón) en vista Gale
  const rc = inR ? project([-23.4, worldY(-23.4, 41) + .2, -41]) : null;
  place(routeBtn, rc, inR && d > 70 && S.layers.route && !S.busy);
  if (rc) routeBtn.style.transform += ' translate(calc(50% - 7px),0)';
  NAMES.forEach(n => place(n.el, inR ? project(n.w) : null, inR && S.layers.names && d >= n.min && d <= (n.max || 1e9)));
  const showStops = inR && S.layers.stops && d <= 70;
  stopEls.forEach((el, i) => {
    el.classList.toggle('small', d > 18);
    el.querySelector('.tag').style.display = (d < 7 || S.sel === i) && d <= 18 ? '' : 'none';
    place(el, showStops ? project(stopW[i]) : null, showStops);
  });
  place(todayEl, inR ? project(todayW) : null, inR && S.layers.stops && d <= 30);
}

// ---- interfaz
const TEXT = {
  globe: ['Marte', 'Girá el planeta y acercate. Gale es donde Curiosity trabaja desde 2012.'],
  gale: ['Cráter Gale', 'Un cráter de 154 km con Mount Sharp en el centro. La ruta está en la llanura del noroeste.'],
  route: ['Ruta de Curiosity', `${fmtKm(TODAY.km)} recorridos en ${nf.format(TODAY.sol)} soles, de Bradbury Landing a hoy.`],
};
function level(){ return S.mode === 'globe' ? 'globe' : S.r.dist > 70 ? 'gale' : 'route'; }
let lastLevel = '';
function ui(){
  const lv = level();
  if (lv !== lastLevel){ lastLevel = lv; $('title').textContent = TEXT[lv][0]; $('sub').textContent = TEXT[lv][1];
    $('cMars').setAttribute('aria-current', lv === 'globe'); $('cGale').setAttribute('aria-current', lv === 'gale'); $('cRoute').setAttribute('aria-current', lv === 'route'); }
  $('time').hidden = lv !== 'route';
  $('hint').style.display = lv === 'route' ? 'none' : '';
  $('hint').textContent = lv === 'globe' ? 'Arrastrá para girar · rueda o tocá Gale para bajar' : 'Arrastrá para moverte · clic derecho o Shift para girar · rueda para acercar';
}
$('cMars').addEventListener('click', () => exitToGlobe());
$('cGale').addEventListener('click', () => { if (S.mode === 'globe') enterRegion('gale'); else if (!S.busy){ S.busy = true; closePanel(); flyRegion(LEVELS.gale, 1400).then(() => { S.busy = false; ui(); }); } });
$('cRoute').addEventListener('click', () => { if (S.mode === 'globe') enterRegion('route'); else if (!S.busy){ S.busy = true; flyRegion(LEVELS.route, 1500).then(() => { S.busy = false; ui(); }); } });

// capas
$('layersBtn').addEventListener('click', () => { const h = !$('layers').hidden; $('layers').hidden = h; $('layersBtn').setAttribute('aria-expanded', String(!h)); });
const LMAP = {lRoute: 'route', lStops: 'stops', lNames: 'names', lReal: 'real', lRelief: 'relief', lGeo: 'geo'};
Object.entries(LMAP).forEach(([id, k]) => $(id).addEventListener('change', e => {
  S.layers[k] = e.target.checked ? 1 : 0;
  if (k === 'real') rebuildWorld();
  if (k === 'relief' && S.layers.relief){ S.layers.geo = 0; $('lGeo').checked = false; }
  if (k === 'geo' && S.layers.geo){ S.layers.relief = 0; $('lRelief').checked = false; }
  $('rampKey').hidden = !S.layers.relief; $('geoKey').hidden = !S.layers.geo;
  dirty = true;
}));

// línea de tiempo
const solIn = $('sol');
$('ticks').innerHTML = STOPS.map((s, i) => `<button style="left:${s.sol/TODAY.sol*100}%" data-i="${i}" aria-label="${s.name}, sol ${s.sol}" aria-pressed="false"></button>`).join('');
$('ticks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openStop(+b.dataset.i); });
function setSol(v){ S.sol = Math.round(v); solIn.value = S.sol; solIn.style.setProperty('--p', (S.sol/TODAY.sol*100) + '%');
  let i = ROUTE.findIndex(p => p[3] > S.sol); if (i < 0) i = ROUTE.length; const p = ROUTE[Math.max(0, i-1)];
  $('solTxt').innerHTML = `<b>Sol ${nf.format(S.sol)}</b> · ${fmtDate(S.sol)}`;
  $('kmTxt').textContent = `${fmtKm(S.sol === 0 ? 0 : p[4])} · ${fmtM(p[2])}`;
  dirty = true; return p; }
solIn.addEventListener('input', () => { stopPlay(); setSol(+solIn.value); });
let playing = false;
const PLAY_IC = '<path d="M3 1.5v11l9-5.5z"/>', PAUSE_IC = '<path d="M3 1.5h3v11H3zM8 1.5h3v11H8z"/>';
function stopPlay(){ playing = false; $('playIco').innerHTML = PLAY_IC; }
$('playBtn').addEventListener('click', () => {
  if (playing){ stopPlay(); return; }
  closePanel(); playing = true; $('playIco').innerHTML = PAUSE_IC;
  if (S.sol >= TODAY.sol) setSol(0);
  S.r.dist = Math.min(S.r.dist, 9);
});
function stepPlay(dt){
  const p = setSol(Math.min(TODAY.sol, S.sol + dt*.16)); // ~32 s toda la misión
  const r = S.r, k = Math.min(1, dt/400); r.tx += (p[0]-r.tx)*k; r.ty += (p[1]-r.ty)*k;
  if (S.sol >= TODAY.sol) stopPlay();
}

// panel de parada
function openStop(i){
  if (S.mode !== 'region' || S.busy) { if (S.mode === 'globe'){ enterRegion('route').then(() => openStop(i)); } return; }
  stopPlay();
  const s = STOPS[i]; S.sel = i;
  stopEls.forEach((el, j) => el.setAttribute('aria-pressed', String(j === i)));
  [...$('ticks').children].forEach((el, j) => el.setAttribute('aria-pressed', String(j === i)));
  $('pimg').src = PHOTOS[s.id]; $('pimg').alt = s.name;
  $('pcap').textContent = `NASA/JPL-Caltech · ${s.id}`;
  $('pkind').textContent = `Parada ${s.n} de ${STOPS.length} · ${s.kind}`;
  $('ptitle').textContent = s.name;
  $('pmeta').textContent = `Sol ${nf.format(s.sol)} · ${s.date}`;
  $('pdesc').textContent = s.desc;
  $('pel').textContent = fmtM(s.elev); $('pkm').textContent = fmtKm(s.km);
  $('plink').href = `https://images.nasa.gov/details/${s.id}`;
  $('psector').hidden = s.name !== 'Boxwork';
  $('prev').disabled = i === 0; $('next').disabled = i === STOPS.length-1;
  $('panel').hidden = false; frEl.classList.add('panel');
  setSol(s.sol);
  // la cámara queda un poco a la izquierda para que el panel no tape la parada
  const r = S.r, dist = 3.2, off = W > 820 ? .9 : 0;
  const rx = Math.cos(r.yaw), rz = -Math.sin(r.yaw); // vector derecha en el suelo (este, norte)
  S.busy = true; flyRegion({tx: s.x + rx*off, ty: s.y + rz*off, dist}, 1300).then(() => { S.busy = false; ui(); });
  dirty = true;
}
function closePanel(){ if (S.sel === null) return; S.sel = null; $('panel').hidden = true; frEl.classList.remove('panel');
  stopEls.forEach(el => el.setAttribute('aria-pressed', 'false')); [...$('ticks').children].forEach(el => el.setAttribute('aria-pressed', 'false')); dirty = true; }
$('pclose').addEventListener('click', closePanel);
$('prev').addEventListener('click', () => S.sel > 0 && openStop(S.sel-1));
$('next').addEventListener('click', () => S.sel < STOPS.length-1 && openStop(S.sel+1));
let toastT = 0;
function toast(t){ const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
$('psector').addEventListener('click', () => opts.onSector());
$('cHome').addEventListener('click', () => opts.onBack());
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape' && S.sel !== null){ closePanel(); e.preventDefault(); }
  if (S.sel !== null && e.key === 'ArrowRight') $('next').click();
  if (S.sel !== null && e.key === 'ArrowLeft') $('prev').click();
}, {capture: true, signal: ac.signal});

// ---- puntero
let drag = null, hoverIdx = -1;
const tip = $('tip');
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  drag = {x: e.clientX, y: e.clientY, moved: 0, rot: e.button === 2 || e.shiftKey};
  cv.classList.add('drag');
});
cv.addEventListener('pointermove', e => {
  if (drag){
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx)+Math.abs(dy);
    if (S.busy) return;
    if (S.mode === 'globe'){
      const k = 2*TAN*(S.g.D-1)/H / D2R * 1.1;
      S.g.lon -= dx*k; S.g.lat = Math.max(-80, Math.min(80, S.g.lat + dy*k));
    } else if (drag.rot){
      S.r.yaw -= dx*.005; S.r.tilt = Math.max(-.6, Math.min(.5, S.r.tilt - dy*.004));
    } else {
      const k = Math.hypot(...sub(cam.T, cam.ro))*2*TAN/H;
      const r2 = norm([cam.rt[0], 0, cam.rt[2]]), f2 = norm([cam.fw[0], 0, cam.fw[2]]);
      const fy = 1/Math.max(Math.sin(cam.pitch), .45);
      const X = -dx*k*r2[0] + dy*k*fy*f2[0], Z = -dx*k*r2[2] + dy*k*fy*f2[2];
      S.r.tx = Math.max(-140, Math.min(140, S.r.tx + X)); S.r.ty = Math.max(-140, Math.min(140, S.r.ty - Z));
      if (playing) stopPlay();
    }
    dirty = true; hideTip(); return;
  }
  hover(e.clientX, e.clientY);
});
const endDrag = e => {
  if (!drag) return;
  const click = drag.moved < 5; drag = null; cv.classList.remove('drag');
  if (click && hoverIdx >= 0){ stopPlay(); setSol(ROUTE[hoverIdx][3]); }
  else if (click && S.mode === 'globe' && !S.busy) clickGlobe(e.clientX, e.clientY);
  ui();
};
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', hideTip);
function clickGlobe(x, y){ // tocar cerca de Gale baja directo
  const r = galeBtn.getBoundingClientRect(); if (galeBtn.style.display !== 'none' && Math.hypot(x - r.left, y - (r.top + r.height/2)) < 30) enterRegion('gale'); }
function hideTip(){ tip.style.display = 'none'; if (hoverIdx >= 0){ hoverIdx = -1; dirty = true; } cv.classList.remove('hov'); }
function hover(x, y){
  if (S.mode !== 'region' || !projRoute.length || S.r.dist > 70){ hideTip(); return; }
  let best = -1, bd = 12*12;
  for (let i = 0; i < projRoute.length; i++){ const p = projRoute[i]; if (!p) continue; const d = (p[0]-x)**2 + (p[1]-y)**2; if (d < bd){ bd = d; best = i; } }
  if (best < 0){ hideTip(); return; }
  if (best !== hoverIdx){ hoverIdx = best; dirty = true; }
  const p = ROUTE[best];
  tip.innerHTML = `<b>Sol ${nf.format(p[3])}</b> · ${fmtDate(p[3])}<br>${fmtM(p[2])} · ${fmtKm(p[4])} recorridos`;
  tip.style.display = 'block'; tip.style.transform = `translate(${Math.min(x + 14, W - 220)}px,${y + 14}px)`;
  cv.classList.add('hov');
}
function zoomBy(f){
  if (S.busy) return;
  if (S.mode === 'globe'){
    const nd = 1 + (S.g.D - 1)*f;
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(ll(S.g.lat, S.g.lon), galeVec))));
    if (nd < DHAND + .02 && f < 1){
      if (ang < .45) { enterRegion('gale'); return; }
      S.g.D = DHAND + .02; toast('Por ahora solo hay datos de Gale. Tocá el cráter para bajar.');
    } else S.g.D = Math.min(4.2, Math.max(DHAND + .02, nd));
  } else {
    const nd = S.r.dist*f;
    if (nd > HAND && f > 1){ exitToGlobe(); return; }
    S.r.dist = Math.max(.7, Math.min(HAND, nd));
  }
  dirty = true; ui();
}
let wheelLock = 0;
cv.addEventListener('wheel', e => { e.preventDefault(); const now = performance.now(); if (now < wheelLock) return;
  const f = Math.exp(Math.max(-1, Math.min(1, e.deltaY*.0018))); zoomBy(f); }, {passive: false});
$('zIn').addEventListener('click', () => zoomBy(.6));
$('zOut').addEventListener('click', () => zoomBy(1/.6));
$('zNorth').addEventListener('click', () => { if (S.mode === 'region' && !S.busy){ S.busy = true; flyRegion({yaw: 0, tilt: 0}, 700).then(() => S.busy = false); } else if (S.mode === 'globe') flyGlobe({lat: 0, lon: S.g.lon, D: S.g.D}, 700); });

// ---- imágenes reales (archivos del artifact)
let texReady = false;
const META = REAL_META;
const bv = b => [b.x0, b.x1, b.y0, b.y1];
uni('uniform4fv', 'uCtxB', bv(META.ctx)); uni('uniform4fv', 'uHiB', bv(META.hirise));
uni('uniform4fv', 'uPB', META.patches.flatMap(bv));
uni('uniform1i', 'uCtx', 0); uni('uniform1i', 'uHi', 1); uni('uniform1i', 'uPatch', 2);
function loadTex(unit, src){ return new Promise((res, rej) => { const im = new Image(); im.onload = () => {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  res(); }; im.onerror = rej; im.src = src; }); }
// texturas vacías mientras cargan
[0,1,2].forEach(u => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3)); });
function rebuildWorld(){
  routeW = ROUTE.map(p => [p[0], worldY(p[0], p[1]) + .015, -p[1]]);
  stopW = STOPS.map(s => [s.x, worldY(s.x, s.y) + .015, -s.y]);
  todayW = [TODAY.x, worldY(TODAY.x, TODAY.y) + .015, -TODAY.y];
  NAMES.forEach(n => n.w = [n.x, worldY(n.x, n.y) + (n.big ? 1.5 : .05), -n.y]);
  dirty = true;
}
uni('uniform1i', 'uDem', 3);
{ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
fetch('/explorar/real/dem.png').then(r => r.blob()).then(b => createImageBitmap(b, {colorSpaceConversion: 'none', premultiplyAlpha: 'none'})).then(bm => {
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
  const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(bm, 0, 0);
  const px = x.getImageData(0, 0, bm.width, bm.height).data, n = bm.width*bm.height;
  const ht = new Float32Array(n), wt = new Float32Array(n);
  for (let i = 0; i < n; i++){ ht[i] = ((px[i*4]*256 + px[i*4+1])/10 - 5000)/1000; wt[i] = px[i*4+2]/255; }
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bm.width, bm.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const d = META.dem; uni('uniform4fv', 'uDemB', [d.x0, d.x1, d.y0, d.y1]); uni('uniform2f', 'uDemN', bm.width, bm.height);
  DEM = {b: d, w: bm.width, h: bm.height, ht, wt}; rebuildWorld();
}).catch(e => console.warn('sin relieve real', e));
Promise.all([loadTex(0, '/explorar/real/ctx_t.jpg'), loadTex(1, '/explorar/real/hirise_t.jpg'), loadTex(2, '/explorar/real/patches_t.jpg')])
  .then(() => { texReady = true; dirty = true; }).catch(e => console.warn('sin imágenes reales', e));

resize(); setSol(TODAY.sol); ui();
// el terreno empieza a compilar apenas se ve el globo
setTimeout(startRegion, par ? 30 : 900);
function setLoading(on){ const e = $('sub'); if (on){ e.dataset.prev = e.textContent; e.textContent = 'Preparando el terreno de Gale…'; } else if (e.dataset.prev){ e.textContent = e.dataset.prev; } }
raf = requestAnimationFrame(frame);
// entrada: el planeta gira suave hasta mostrar Gale
if (opts.start === 'route') enterRegion('route'); else flyGlobe({lat: GALE.lat + 6, lon: GALE.lon - 14, D: 2.8}, 2600);
return () => { ac.abort(); cancelAnimationFrame(raf); playing = false; anim = null; gl.getExtension("WEBGL_lose_context")?.loseContext(); root.innerHTML = ""; };
}

/**
 * Precarga desde el inicio: compila los dos shaders en un contexto aparte (Chrome guarda
 * el programa compilado y el freeroam lo reusa) y baja las imágenes y el relieve reales.
 */
export function prewarmFreeroam(): void {
  for (const u of ['/explorar/real/ctx_t.jpg', '/explorar/real/hirise_t.jpg', '/explorar/real/patches_t.jpg', '/explorar/real/dem.png'])
    fetch(u).catch(() => {});
  try {
    const c = document.createElement('canvas'); c.width = c.height = 4;
    const gl = c.getContext('webgl2'); if (!gl) return;
    const par = gl.getExtension('KHR_parallel_shader_compile');
    if (!par) return; // sin compilación en paralelo bloquearía el home: no vale la pena
    const ps = [GLOBE_FS, REGION_FS].map(fs => { const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]){ const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; });
    const t = setInterval(() => {
      if (!ps.every(p => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) return;
      clearInterval(t); ps.forEach(p => gl.getProgramParameter(p, gl.LINK_STATUS));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }, 300);
  } catch { /* sin precarga */ }
}
