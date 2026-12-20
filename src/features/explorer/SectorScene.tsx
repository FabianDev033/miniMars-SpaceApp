"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type MutableRefObject, useCallback, useEffect, useMemo } from "react";
import { bakeTile } from "../game/terrain/terrainBake";
import * as THREE from "three";
import { RETRO_DITHER, RETRO_PIXEL } from "../home/scene/retro";
import { type Basis, type Orbit, basisFor, stopWorld } from "./sector";
import { sectorFragment, sectorVertex } from "./sectorShader";
import { STOPS } from "./stops";

export type SceneState = {
  /** Cámara actual (se acerca sola a `goal`). */
  cam: Orbit;
  goal: Orbit;
  /** Parada elegida (−1 = todo el sector). */
  sel: number;
  /** Cuándo empezó el pulso del escáner (ms de `performance.now`), −1 = nunca. */
  pulseAt: number;
};

type Props = {
  state: MutableRefObject<SceneState>;
  animate: boolean;
  /** Se llama en cada cuadro con la cámara, para pegar el HTML al suelo. */
  onFrame: (b: Basis) => void;
};

const KEYS = ["tx", "tz", "dist", "yaw", "pitch"] as const;

function Ground({ state, animate, onFrame }: Props) {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const tile = useMemo(() => bakeTile(gl), [gl]);
  useEffect(() => () => tile.dispose(), [tile]);
  const uniforms = useMemo(
    () => ({
      uRes: { value: new THREE.Vector2(1, 1) },
      uView: { value: new THREE.Vector2(1, 1) },
      uPos: { value: new THREE.Vector3() },
      uF: { value: new THREE.Vector3() },
      uR: { value: new THREE.Vector3() },
      uU: { value: new THREE.Vector3() },
      uC: { value: new THREE.Vector3() },
      uDither: { value: RETRO_DITHER },
      uTime: { value: 0 },
      uTile: { value: null as THREE.Texture | null },
      uSel: { value: -1 },
      uPulse: { value: 9 },
      uS: { value: STOPS.map((s) => new THREE.Vector2(stopWorld(s).x, stopWorld(s).z)) },
    }),
    [],
  );
  uniforms.uTile.value = tile.texture;
  /* r3f copia cada uniform al material ({ ...u }), así que un número que se cambia acá no le llegaría:
     el material usa directamente este objeto. */
  const bindUniforms = useCallback(
    (m: THREE.ShaderMaterial | null) => {
      if (m) m.uniforms = uniforms;
    },
    [uniforms],
  );
  const buf = useMemo(() => new THREE.Vector2(), []);

  useFrame(({ gl, clock }, delta) => {
    const s = state.current;
    const k = animate ? 1 - Math.exp(-Math.min(delta, 0.05) * 2.6) : 1;
    for (const key of KEYS) s.cam[key] += (s.goal[key] - s.cam[key]) * k;
    // En la vista general el dron gira muy despacio.
    if (animate && s.sel < 0) s.goal.yaw += delta * 0.012;

    const b = basisFor(s.cam, size.width, size.height);
    gl.getDrawingBufferSize(buf);
    uniforms.uRes.value.copy(buf);
    uniforms.uView.value.set(size.width, size.height);
    uniforms.uPos.value.set(...b.pos);
    uniforms.uF.value.set(...b.f);
    uniforms.uR.value.set(...b.r);
    uniforms.uU.value.set(...b.u);
    uniforms.uC.value.set(b.cx, b.cy, b.focal);
    uniforms.uTime.value = animate ? clock.elapsedTime : 0;
    uniforms.uSel.value = s.sel;
    uniforms.uPulse.value = s.pulseAt < 0 || !animate ? 9 : (performance.now() - s.pulseAt) / 1400;
    onFrame(b);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={bindUniforms} vertexShader={sectorVertex} fragmentShader={sectorFragment} uniforms={uniforms} depthTest={false} depthWrite={false} />
    </mesh>
  );
}

/** El sector boxwork en 3D visto desde un dron, a baja resolución (mismo retro que el home y el juego). */
export default function SectorScene(props: Props) {
  return (
    <Canvas className="!absolute inset-0" style={{ imageRendering: "pixelated" }} dpr={1 / RETRO_PIXEL} flat gl={{ antialias: false }} aria-hidden>
      <Ground {...props} />
    </Canvas>
  );
}
