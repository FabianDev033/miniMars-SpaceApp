/* HTML del freeroam (se inserta en el contenedor). */
export const MARKUP = `<div class="fr">
<canvas id="gl" aria-label="Mapa 3D de Marte. Arrastrá para moverte y usá la rueda para acercarte."></canvas>
<canvas id="ov" aria-hidden="true"></canvas>
<div class="scan"></div><div class="vig"></div>
<div id="marks"></div>
<div id="veil"></div>

<header>
  <nav class="crumbs" aria-label="Nivel">
    <button id="cHome">← Inicio</button><span>·</span><button id="cMars">Marte</button><span>/</span><button id="cGale">Cráter Gale</button><span>/</span><button id="cRoute">Ruta de Curiosity</button>
  </nav>
  <h1 id="title">Marte</h1>
  <p id="sub"></p>
</header>

<div id="tools">
  <button class="btn" id="layersBtn" aria-expanded="false" aria-controls="layers">Capas</button>
  <div id="layers" hidden>
    <label><input type="checkbox" id="lRoute" checked>Ruta de Curiosity</label>
    <label><input type="checkbox" id="lStops" checked>Paradas con fotos</label>
    <label><input type="checkbox" id="lNames" checked>Nombres de lugares</label>
    <label><input type="checkbox" id="lReal" checked>Imagen y relieve reales</label>
    <div class="hd">Color del suelo</div>
    <label><input type="checkbox" id="lRelief">Altura</label>
    <div class="ramp" id="rampKey" hidden>
      <div class="bar" style="background:linear-gradient(to right,#2E3B5C,#5F8F95,#B9A57E,#E8E2EE)"></div>
      <div class="row"><span>−4.500 m</span><span>+1.000 m</span></div>
    </div>
    <label><input type="checkbox" id="lGeo">Unidades geológicas</label>
    <div class="units" id="geoKey" hidden>
      <div><i style="background:#8E8170"></i>Llanura de Bradbury</div>
      <div><i style="background:#6FA39C"></i>Murray · fondo del lago</div>
      <div><i style="background:#D99AA9"></i>Vera Rubin · hematita</div>
      <div><i style="background:#A9C48F"></i>Glen Torridon · arcillas</div>
      <div><i style="background:#A59ED0"></i>Sulfatos</div>
      <div><i style="background:#57536B"></i>Capas altas, sin explorar</div>
      <small>Aproximado, por altura sobre la ruta.</small>
    </div>
  </div>
  <div id="zoom">
    <button id="zIn" aria-label="Acercar">+</button>
    <button id="zOut" aria-label="Alejar">−</button>
    <button id="zNorth" aria-label="Mirar al norte" style="font-size:13px">N</button>
  </div>
</div>

<div id="bottom">
  <div id="hint">Arrastrá para girar el planeta · rueda para acercar</div>
  <div id="time" hidden>
    <button id="playBtn" aria-label="Recorrer la ruta"><svg viewBox="0 0 14 14" id="playIco"><path d="M3 1.5v11l9-5.5z"/></svg></button>
    <div class="track">
      <div class="ticks" id="ticks"></div>
      <input type="range" id="sol" min="0" max="5107" value="5107" step="1" aria-label="Sol de la misión">
      <div class="tl"><span id="solTxt"></span><span id="kmTxt"></span></div>
    </div>
  </div>
  <div id="scale" hidden><span id="scaleTxt"></span><i id="scaleBar"></i></div>
</div>

<aside id="panel" hidden aria-live="polite">
  <button id="pclose" aria-label="Cerrar">×</button>
  <div class="body">
    <figure><img id="pimg" alt=""><figcaption id="pcap"></figcaption></figure>
    <div class="kind" id="pkind"></div>
    <h2 id="ptitle"></h2>
    <div class="meta" id="pmeta"></div>
    <p class="desc" id="pdesc"></p>
    <div class="facts">
      <div class="fact"><span>Altura</span><b id="pel"></b></div>
      <div class="fact"><span>Recorrido hasta acá</span><b id="pkm"></b></div>
    </div>
    <a id="plink" target="_blank" rel="noopener">Ver la foto original en NASA ↗</a>
    <button class="btn lilac" id="psector" hidden>Entrar al sector boxwork en 3D →</button>
  </div>
  <div class="foot"><button class="btn" id="prev">← Anterior</button><button class="btn" id="next">Siguiente →</button></div>
</aside>

<div id="tip"></div>
<div id="toast" role="status"></div>
<div id="credit" hidden>Imagen: NASA/JPL/UArizona (HiRISE) · NASA/JPL/MSSS (CTX)</div>


</div>`;
