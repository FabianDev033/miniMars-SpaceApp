"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RETRO_DITHER, RETRO_PIXEL } from "../../home/scene/retro";
import type { Daytime } from "./daytime";
import { bakeSpots, bakeTile, spotBox } from "./terrainBake";
import { MAX_FOG, MAX_SPOTS, terrainFragment, terrainVertex } from "./terrainShader";
import type { View } from "./view";

export type FogPatch = { x: number; d: number };

/** Un lugar del mapa con su tipo de suelo: 1 cresta, 2 ciencia, 3 niebla, 4 refugio, 5 cresta grande. */
export type Spot = { x: number; d: number; kind: number };

/** Reacción del suelo al dado. `kind`: 1 polvo, 2 resbalón, 2.6 común, 3 raro, 3.5 épico, 4 legendario. `at`: performance.now() al caer. */
export type Burst = { x: number; d: number; kind: number; color: string; at: number };

type Props = { view: View; camD: number; fog: FogPatch[]; daytime: Daytime; burst: Burst | null; spots: Spot[]; /** Clima: remolinos y tormenta, de 0 a 1 (se funden solos). */ weather: { devils: number; storm: number }; /** Animar nubes y polvo (apagado con movimiento reducido). */ animate: boolean };

function Ground({ view, camD, fog, daytime, burst, spots, weather, animate }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const tile = useMemo(() => bakeTile(gl), [gl]);
  useEffect(() => () => tile.dispose(), [tile]);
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
      uSpot: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Vector4()) },
      uTile: { value: null as THREE.Texture | null },
      uSpots: { value: null as THREE.Texture | null },
      uSpotBox: { value: new THREE.Vector4(0, 0, 1, 1) },
      uDevils: { value: 0 },
      uStorm: { value: 0 },
      uBurstCol: { value: new THREE.Color() },
    }),
    [],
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

  useEffect(() => {
    const box = spotBox(spots);
    const rt = bakeSpots(gl, spots, box);
    uniforms.uSpots.value = rt.texture;
    uniforms.uSpotBox.value.set(box.x0, box.d0, box.w, box.d);
    invalidate();
    return () => rt.dispose();
  }, [gl, spots, uniforms, invalidate]);

  useEffect(() => {
    uniforms.uSpot.value.forEach((v, i) => {
      const p = spots[i];
      v.set(p?.x ?? 0, p?.d ?? 0, p?.kind ?? 0, 0);
    });
    invalidate();
  }, [spots, uniforms, invalidate]);

  useEffect(() => {
    if (burst) uniforms.uBurstCol.value.set(burst.color);
  }, [burst, uniforms]);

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
      <shaderMaterial vertexShader={terrainVertex} fragmentShader={terrainFragment} uniforms={uniforms} depthTest={false} depthWrite={false} />
    </mesh>
  );
}

/** El suelo de Marte en 3D, a baja resolución (mismo retro que el home). Con movimiento reducido solo redibuja cuando algo cambia. */
export default function TerrainScene(props: Props) {
  return (
    <Canvas
      className="!absolute inset-0"
      style={{ imageRendering: "pixelated" }}
      frameloop={props.animate ? "always" : "demand"}
      dpr={1 / RETRO_PIXEL}
      flat
      gl={{ antialias: false }}
      aria-hidden
    >
      <Ground {...props} />
    </Canvas>
  );
}
