"use client";

import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { GALE, faceRotation, nearestAngle } from "~/domain/geo";
import { computePlanetLayout } from "../layout";
import type { HomePhase } from "../phase";
import { craterCenters, craterRadii, galeCenter, marsFragment, marsVertex } from "./marsShader";

/** Una vuelta cada 3 minutos. */
const SPIN_SPEED = (Math.PI * 2) / 180;
/** Cuánto tarda en acomodarse (segundos aprox. hasta el 63 %; ~1,5 s en total). */
const SMOOTH = 0.42;
/** Inclinación de reposo en el home (un poco de hemisferio norte a la vista). */
const HOME_TILT = 0.18;
/** En Jugar, el polo mira a la cámara: el horizonte muestra la zona ecuatorial. */
const PLAY_TILT = Math.PI / 2 - 0.25;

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
  const screenTmp = useMemo(() => new THREE.Vector3(), []);

  const uniforms = useMemo(
    () => ({
      uLight: { value: new THREE.Vector3(-0.55, 0.45, 0.7).normalize() },
      uGale: { value: galeVec.clone() },
      uMarker: { value: 1 },
      uCaps: { value: 1 },
      uCraters: { value: craterCenters.map((c) => new THREE.Vector3(...c)) },
      uCraterR: { value: craterRadii },
    }),
    [galeVec],
  );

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
    const markerTarget = phase === "home" ? 1 : 0;
    const capsTarget = phase === "play" ? 0 : 1;

    if (snap) {
      o.position.set(...target.position);
      o.scale.setScalar(target.radius);
      tl.rotation.x = tiltTarget;
      uniforms.uMarker.value = markerTarget;
      uniforms.uCaps.value = capsTarget;
    } else {
      easing.damp3(o.position, target.position, SMOOTH, dt);
      easing.damp3(o.scale, [target.radius, target.radius, target.radius], SMOOTH, dt);
      easing.damp(tl.rotation, "x", tiltTarget, SMOOTH, dt);
      easing.damp(uniforms.uMarker, "value", markerTarget, markerTarget > 0.5 ? 0.3 : 0.08, dt);
      easing.damp(uniforms.uCaps, "value", capsTarget, 0.3, dt);
    }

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
      const facing = screenTmp.copy(tmp).sub(centerTmp).normalize().z;
      tmp.project(state.camera);
      const x = ((tmp.x + 1) / 2) * state.size.width;
      const y = ((1 - tmp.y) / 2) * state.size.height;
      label.style.transform = `translate(${x}px, ${y}px)`;
      label.style.opacity = phase === "home" && facing > 0.35 ? "1" : "0";
    }
  });

  return (
    <group ref={outer}>
      {/* Halo fino de atmósfera, siempre de frente a la cámara. */}
      <mesh renderOrder={-1}>
        <ringGeometry args={[1.003, 1.016, 160]} />
        <meshBasicMaterial color="#C08470" transparent opacity={0.35} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={tilt}>
      <group ref={inner}>
        <mesh>
          <sphereGeometry args={[1, 128, 96]} />
          <shaderMaterial vertexShader={marsVertex} fragmentShader={marsFragment} uniforms={uniforms} />
        </mesh>
      </group>
      </group>
    </group>
  );
}
