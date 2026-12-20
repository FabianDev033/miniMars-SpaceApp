"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RETRO_DITHER, RETRO_PIXEL } from "../../home/scene/retro";
import { MAX_FOG, terrainFragment, terrainVertex } from "./terrainShader";
import type { View } from "./view";

export type FogPatch = { x: number; d: number };

type Props = { view: View; camD: number; fog: FogPatch[]; /** Animar nubes y polvo (apagado con movimiento reducido). */ animate: boolean };

function Ground({ view, camD, fog, animate }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const uniforms = useMemo(
    () => ({
      uRes: { value: new THREE.Vector2(1, 1) },
      uView: { value: new THREE.Vector2(1, 1) },
      uCam: { value: new THREE.Vector3() },
      uCamD: { value: 0 },
      uDither: { value: RETRO_DITHER },
      uTime: { value: 0 },
      uFog: { value: Array.from({ length: MAX_FOG }, () => new THREE.Vector4()) },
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

  useFrame(({ gl, clock }) => {
    gl.getDrawingBufferSize(buf);
    uniforms.uRes.value.copy(buf);
    if (animate) uniforms.uTime.value = clock.elapsedTime;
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
