"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RETRO_DITHER, RETRO_PIXEL } from "../../home/scene/retro";
import type { Daytime } from "./daytime";
import { bakeSpots, bakeTile, spotBox } from "./terrainBake";
import { MAX_FOG, MAX_LIT, terrainFragment, terrainVertex } from "./terrainShader";
import type { View } from "./view";
import { RELIEF_BOX, type Relief, useRelief } from "./relief";

export type FogPatch = { x: number; d: number };

/** Un lugar del mapa con su tipo de suelo: 1 cresta, 2 ciencia, 3 niebla, 4 refugio, 5 cresta grande. */
export type Spot = { x: number; d: number; kind: number };

/** Reacción del suelo al dado. `kind`: 1 polvo, 2 resbalón, 2.6 común, 3 raro, 3.5 épico, 4 legendario. `at`: performance.now() al caer. */
export type Burst = { x: number; d: number; kind: number; color: string; at: number };

type Props = { view: View; camD: number; fog: FogPatch[]; daytime: Daytime; burst: Burst | null; spots: Spot[]; /** Clima: remolinos y tormenta, de 0 a 1 (se funden solos). */ weather: { devils: number; storm: number }; /** Animar nubes y polvo (apagado con movimiento reducido). */ animate: boolean };

/** Gris neutro mientras baja la textura real. */
const NEUTRAL = (() => {
  const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
})();

/** Texturas de Mastcam (arena, grava, roca en R, G, B), repetibles. Ver public/juego/mastcam.jpg. */
function useMastcam(invalidate: () => void) {
  const [tex, setTex] = useState<THREE.Texture>(NEUTRAL);
  useEffect(() => {
    let alive = true;
    let loaded: THREE.Texture | null = null;
    new THREE.TextureLoader().load("/juego/mastcam.jpg", (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      loaded = t;
      if (alive) {
        setTex(t);
        invalidate();
      } else t.dispose();
    });
    return () => {
      alive = false;
      loaded?.dispose();
    };
  }, [invalidate]);
  return tex;
}

/** El relieve real como textura RG de medio float (filtrable en WebGL2), igual que lo lee el JS. */
function useReliefTexture(invalidate: () => void) {
  const relief = useRelief();
  const tex = useMemo(() => (relief ? reliefTexture(relief) : null), [relief]);
  useEffect(() => {
    invalidate();
    return () => tex?.dispose();
  }, [tex, invalidate]);
  return tex;
}

function reliefTexture(r: Relief) {
  const { w, h } = RELIEF_BOX;
  const data = new Uint16Array(w * h * 2);
  for (let i = 0; i < w * h; i++) {
    data[2 * i] = THREE.DataUtils.toHalfFloat(r.near[i]!);
    data[2 * i + 1] = THREE.DataUtils.toHalfFloat(r.far[i]!);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function Ground({ view, camD, fog, daytime, burst, spots, weather, animate, lite, onSlow }: Props & GroundExtra) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const tile = useMemo(() => bakeTile(gl), [gl]);
  useEffect(() => () => tile.dispose(), [tile]);
  const rock = useMastcam(invalidate);
  const relief = useReliefTexture(invalidate);
  const uniforms = useMemo(
    () => ({
      uRes: { value: new THREE.Vector2(1, 1) },
      uView: { value: new THREE.Vector2(1, 1) },
      uCam: { value: new THREE.Vector3() },
      uCamD: { value: 0 },
      uDither: { value: RETRO_DITHER },
      uTime: { value: 0 },
      uFog: { value: Array.from({ length: MAX_FOG }, () => new THREE.Vector4()) },
      uSun: { value: new THREE.Vector3() },
      uSunCol: { value: new THREE.Vector3() },
      uAmb: { value: new THREE.Vector3() },
      uSkyLo: { value: new THREE.Vector3() },
      uGlow: { value: new THREE.Vector3() },
      uHaze: { value: new THREE.Vector3() },
      uGlowK: { value: 0 },
      uFogK: { value: 0.028 },
      uStars: { value: 1 },
      uMist: { value: 0 },
      uBurst: { value: new THREE.Vector4() },
      uSpot: { value: Array.from({ length: MAX_LIT }, () => new THREE.Vector4()) },
      uLite: { value: 0 },
      uTile: { value: null as THREE.Texture | null },
      uSpots: { value: null as THREE.Texture | null },
      uRock: { value: null as THREE.Texture | null },
      uRelief: { value: null as THREE.Texture | null },
      uReliefOn: { value: 0 },
      uSpotBox: { value: new THREE.Vector4(0, 0, 1, 1) },
      uDevils: { value: 0 },
      uStorm: { value: 0 },
      uBurstCol: { value: new THREE.Color() },
    }),
    [],
  );
  /* r3f copia cada uniform al material ({ ...u }), así que un número que se cambia acá no le llegaría:
     el material usa directamente este objeto. */
  const bindUniforms = useCallback(
    (m: THREE.ShaderMaterial | null) => {
      if (m) m.uniforms = uniforms;
    },
    [uniforms],
  );
  const buf = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    uniforms.uCam.value.set(view.cx, view.hz, view.f);
    uniforms.uView.value.set(view.w, view.h);
    uniforms.uCamD.value = camD;
    uniforms.uFog.value.forEach((v, i) => {
      const f = fog[i];
      v.set(f?.x ?? 0, f?.d ?? 0, f ? 1 : 0, 0);
    });
    invalidate();
  }, [view, camD, fog, uniforms, invalidate]);

  useEffect(() => {
    const u = uniforms;
    u.uSun.value.fromArray(daytime.sun);
    u.uSunCol.value.fromArray(daytime.sunCol);
    u.uAmb.value.fromArray(daytime.amb);
    u.uSkyLo.value.fromArray(daytime.skyLo);
    u.uGlow.value.fromArray(daytime.glow);
    u.uHaze.value.fromArray(daytime.haze);
    u.uGlowK.value = daytime.glowK;
    u.uFogK.value = daytime.fogK;
    u.uStars.value = daytime.stars;
    u.uMist.value = daytime.mist;
    invalidate();
  }, [daytime, uniforms, invalidate]);

  uniforms.uTile.value = tile.texture;
  uniforms.uRock.value = rock;
  uniforms.uRelief.value = relief ?? NEUTRAL;
  uniforms.uReliefOn.value = relief ? 1 : 0;

  useEffect(() => {
    const box = spotBox(spots);
    const rt = bakeSpots(gl, spots, box);
    uniforms.uSpots.value = rt.texture;
    uniforms.uSpotBox.value.set(box.x0, box.d0, box.w, box.d);
    invalidate();
    return () => rt.dispose();
  }, [gl, spots, uniforms, invalidate]);

  useEffect(() => {
    const lit = spots.filter((p) => p.kind === 3 || p.kind === 4);
    uniforms.uSpot.value.forEach((v, i) => {
      const p = lit[i];
      v.set(p?.x ?? 0, p?.d ?? 0, p?.kind ?? 0, 0);
    });
    invalidate();
  }, [spots, uniforms, invalidate]);

  useEffect(() => {
    if (burst) uniforms.uBurstCol.value.set(burst.color);
  }, [burst, uniforms]);

  uniforms.uLite.value = lite ? 1 : 0;
  /* Si la GPU no da abasto (cuadros de más de ~45 ms), se avisa una vez para bajar la calidad. */
  const slow = useRef({ n: 0, bad: 0, done: false });
  useFrame((_, dt) => {
    const m = slow.current;
    if (m.done || !animate) return;
    m.n++;
    if (m.n > 20 && dt > 0.045) m.bad++;
    if (m.n > 20 && m.n % 60 === 0) {
      if (m.bad > 30) {
        m.done = true;
        onSlow();
      }
      m.bad = 0;
    }
  });

  useFrame(({ gl, clock }, dt) => {
    const k = animate ? Math.min(1, dt * 0.8) : 1;
    uniforms.uDevils.value += (weather.devils - uniforms.uDevils.value) * k;
    uniforms.uStorm.value += (weather.storm - uniforms.uStorm.value) * k;
    gl.getDrawingBufferSize(buf);
    uniforms.uRes.value.copy(buf);
    if (animate) uniforms.uTime.value = clock.elapsedTime;
    const age = burst ? (performance.now() - burst.at) / 1000 : 9;
    uniforms.uBurst.value.set(burst?.x ?? 0, burst?.d ?? 0, age, animate && age < 3 ? burst!.kind : 0);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={bindUniforms} vertexShader={terrainVertex} fragmentShader={terrainFragment} uniforms={uniforms} depthTest={false} depthWrite={false} />
    </mesh>
  );
}

type GroundExtra = { lite: boolean; onSlow: () => void };

/**
 * El suelo de Marte en 3D, a baja resolución (mismo retro que el home). Con movimiento reducido solo redibuja cuando algo cambia.
 *
 * Si la GPU va lenta baja la calidad (pixel más grande, menos pasos). Si el navegador pierde el contexto WebGL
 * (pasa en Windows cuando la placa se traba), se vuelve a crear el canvas en calidad baja.
 */
export default function TerrainScene(props: Props) {
  const [lite, setLite] = useState(false);
  const [gen, setGen] = useState(0);
  return (
    <Canvas
      key={gen}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        el.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          console.warn("MiniMars: se perdió el contexto WebGL del terreno; se recrea en calidad baja.");
          window.setTimeout(() => {
            setLite(true);
            setGen((g) => g + 1);
          }, 300);
        });
      }}
      className="!absolute inset-0"
      style={{ imageRendering: "pixelated" }}
      frameloop={props.animate ? "always" : "demand"}
      dpr={1 / (lite ? RETRO_PIXEL * 1.6 : RETRO_PIXEL)}
      flat
      gl={{ antialias: false }}
      aria-hidden
    >
      <Ground
        {...props}
        lite={lite}
        onSlow={() => {
          console.info("MiniMars: el terreno va lento en esta GPU; bajo la calidad.");
          setLite(true);
        }}
      />
    </Canvas>
  );
}
