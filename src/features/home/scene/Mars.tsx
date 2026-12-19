"use client";

import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { GALE, faceRotation, nearestAngle } from "~/domain/geo";
import { computePlanetLayout } from "../layout";
import type { HomePhase } from "../phase";
import {
  coreFragment,
  coreVertex,
  craterCenters,
  craterRadii,
  dotsFragment,
  dotsVertex,
  fibonacciCap,
  fibonacciSphere,
  galeCenter,
} from "./marsShader";
import { Orbit } from "./Orbit";

/** Una vuelta cada 3 minutos. */
const SPIN_SPEED = (Math.PI * 2) / 180;
/** Cuánto tarda en acomodarse (~1,5 s en total). */
const SMOOTH = 0.42;
/** Inclinación de reposo en el home (un poco de hemisferio norte a la vista). */
const HOME_TILT = 0.18;
/** En Jugar, el polo mira a la cámara: el horizonte muestra la zona ecuatorial. */
const PLAY_TILT = Math.PI / 2 - 0.25;
/** Cantidad de puntos del dotwork (global y en la zona de Gale). */
const DOT_COUNT = 110_000;
const DETAIL_COUNT = 110_000;
const DETAIL_CAP = 0.7;
/** Tamaño de punto relativo al radio en píxeles. */
const DOT_SIZE = 0.0125;

type Props = {
  phase: HomePhase;
  reduceMotion: boolean;
  /** Etiqueta HTML (fuera del canvas) que sigue al cráter Gale en pantalla. */
  galeLabel?: React.RefObject<HTMLDivElement | null>;
};

export function Mars({ phase, reduceMotion, galeLabel }: Props) {
  const outer = useRef<THREE.Group>(null); // posición y escala
  const tilt = useRef<THREE.Group>(null); // inclinación (eje X)
  const inner = useRef<THREE.Group>(null); // giro sobre su eje (Y)
  const started = useRef(false);

  const galeVec = useMemo(() => new THREE.Vector3(...galeCenter), []);
  const face = useMemo(() => faceRotation(GALE.latDeg, GALE.lonDeg), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const centerTmp = useMemo(() => new THREE.Vector3(), []);
  const dirTmp = useMemo(() => new THREE.Vector3(), []);
  const dots = useMemo(() => fibonacciSphere(DOT_COUNT), []);
  const detailDots = useMemo(() => fibonacciCap(DETAIL_COUNT, galeCenter, DETAIL_CAP), []);
  const light = useMemo(() => new THREE.Vector3(-0.55, 0.45, 0.7).normalize(), []);

  // Valores que se animan entre fases. Se escriben en cada material en cada frame
  // (R3F copia los uniforms al crear el material, así que no se comparten por referencia).
  const anim = useRef({ marker: 1, caps: 1, detail: 0, grid: 1 });
  const orbitOpacity = useRef({ value: 1 });
  const dotsMat = useRef<THREE.ShaderMaterial>(null);
  const detailMat = useRef<THREE.ShaderMaterial>(null);
  const coreMat = useRef<THREE.ShaderMaterial>(null);

  const dotUniforms = useMemo(() => makeDotUniforms(DOT_SIZE, 0, light, galeVec), [light, galeVec]);
  const detailUniforms = useMemo(() => makeDotUniforms(DOT_SIZE / 2.4, 1, light, galeVec), [light, galeVec]);
  const coreUniforms = useMemo(() => ({ uLight: { value: light }, uGrid: { value: 1 } }), [light]);

  useFrame((state, rawDelta) => {
    const o = outer.current;
    const tl = tilt.current;
    const i = inner.current;
    if (!o || !tl || !i) return;

    const dt = Math.min(rawDelta, 0.1);
    const { width, height } = state.viewport;
    const target = computePlanetLayout(phase, { width, height });

    // Arranque: en el primer frame va directo a su lugar, sin animar.
    const snap = reduceMotion || !started.current;
    if (!started.current) {
      started.current = true;
      i.rotation.y = face.y - 0.55; // Gale a la izquierda de la cara visible
    }

    const tiltTarget = phase === "explore" ? face.x : phase === "play" ? PLAY_TILT : HOME_TILT;
    const home = phase === "home";

    const goal = {
      marker: home ? 1 : 0,
      caps: phase === "play" ? 0 : 1,
      detail: phase === "explore" ? 1 : 0,
      grid: home ? 1 : 0.35,
    };
    const a = anim.current;

    if (snap) {
      o.position.set(...target.position);
      o.scale.setScalar(target.radius);
      tl.rotation.x = tiltTarget;
      Object.assign(a, goal);
      orbitOpacity.current.value = home ? 1 : 0;
    } else {
      easing.damp3(o.position, target.position, SMOOTH, dt);
      easing.damp3(o.scale, [target.radius, target.radius, target.radius], SMOOTH, dt);
      easing.damp(tl.rotation, "x", tiltTarget, SMOOTH, dt);
      easing.damp(a, "marker", goal.marker, home ? 0.3 : 0.08, dt);
      easing.damp(a, "caps", goal.caps, 0.3, dt);
      easing.damp(a, "detail", goal.detail, 0.35, dt);
      easing.damp(a, "grid", goal.grid, 0.3, dt);
      easing.damp(orbitOpacity.current, "value", home ? 1 : 0, home ? 0.5 : 0.12, dt);
    }

    // Pasar los valores a los materiales. El tamaño de los puntos sigue al
    // radio del planeta en píxeles reales.
    const px = o.scale.x * state.camera.zoom * state.viewport.dpr;
    for (const mat of [dotsMat.current, detailMat.current]) {
      if (!mat) continue;
      setUniform(mat, "uPx", px);
      setUniform(mat, "uMarker", a.marker);
      setUniform(mat, "uCaps", a.caps);
      setUniform(mat, "uDetail", a.detail);
    }
    if (coreMat.current) setUniform(coreMat.current, "uGrid", a.grid);

    // Giro: en Explorar se frena con Gale de frente; si no, gira lento.
    if (phase === "explore") {
      const y = nearestAngle(i.rotation.y, face.y);
      if (reduceMotion) i.rotation.y = y;
      else easing.damp(i.rotation, "y", y, SMOOTH, dt);
    } else if (!reduceMotion) {
      i.rotation.y += SPIN_SPEED * dt * (phase === "play" ? 0.5 : 1);
    }

    // Etiqueta de Gale: solo en el home y cuando el cráter mira a la cámara.
    const label = galeLabel?.current;
    if (label) {
      tmp.copy(galeVec).applyMatrix4(i.matrixWorld);
      o.getWorldPosition(centerTmp);
      const facing = dirTmp.copy(tmp).sub(centerTmp).normalize().z;
      tmp.project(state.camera);
      const x = ((tmp.x + 1) / 2) * state.size.width;
      const y = ((1 - tmp.y) / 2) * state.size.height;
      label.style.transform = `translate(${x}px, ${y}px)`;
      label.style.opacity = home && facing > 0.35 ? "1" : "0";
    }
  });

  return (
    <group ref={outer}>
      {/* Halo fino de atmósfera, siempre de frente a la cámara. */}
      <mesh renderOrder={-1}>
        <ringGeometry args={[1.004, 1.012, 192]} />
        <meshBasicMaterial color="#C08470" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
      </mesh>
      <Orbit opacity={orbitOpacity} reduceMotion={reduceMotion} />
      <group ref={tilt}>
        <group ref={inner}>
          <mesh>
            <sphereGeometry args={[0.993, 128, 96]} />
            <shaderMaterial ref={coreMat} vertexShader={coreVertex} fragmentShader={coreFragment} uniforms={coreUniforms} />
          </mesh>
          <points frustumCulled={false}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[dots, 3]} />
            </bufferGeometry>
            <shaderMaterial
              ref={dotsMat}
              vertexShader={dotsVertex}
              fragmentShader={dotsFragment}
              uniforms={dotUniforms}
              transparent
              depthWrite={false}
            />
          </points>
          <points frustumCulled={false}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[detailDots, 3]} />
            </bufferGeometry>
            <shaderMaterial
              ref={detailMat}
              vertexShader={dotsVertex}
              fragmentShader={dotsFragment}
              uniforms={detailUniforms}
              transparent
              depthWrite={false}
            />
          </points>
        </group>
      </group>
    </group>
  );
}

function setUniform(mat: THREE.ShaderMaterial, name: string, value: number) {
  const u = mat.uniforms[name];
  if (u) u.value = value;
}

function makeDotUniforms(size: number, layer: 0 | 1, light: THREE.Vector3, gale: THREE.Vector3) {
  return {
    uPx: { value: 500 },
    uSize: { value: size },
    uLayer: { value: layer },
    uDetail: { value: 0 },
    uLight: { value: light },
    uGale: { value: gale },
    uMarker: { value: 1 },
    uCaps: { value: 1 },
    uCraters: { value: craterCenters.map((c) => new THREE.Vector3(...c)) },
    uCraterR: { value: craterRadii },
  };
}
