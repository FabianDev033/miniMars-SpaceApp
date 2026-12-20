"use client";

import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { GALE, faceRotation, latLonToVector, nearestAngle } from "~/domain/geo";
import { computePlanetLayout } from "../layout";
import type { HomePhase } from "../phase";
import { planetFragment, planetVertex, glowFragment, glowVertex, shellFragment, shellVertex } from "./planetShader";
import { type ScanPulse, pulseProgress } from "./pulse";

/** Una vuelta cada 3 minutos. */
const SPIN_SPEED = (Math.PI * 2) / 180;
/** Cuánto tarda en acomodarse (~1,5 s en total). */
const SMOOTH = 0.42;
/** Inclinación de reposo en el home (un poco de hemisferio norte a la vista). */
const HOME_TILT = 0.14;
/** En Jugar, el polo mira a la cámara: el horizonte muestra la zona ecuatorial. */
const PLAY_TILT = Math.PI / 2 - 0.25;
/** Una pasada del barrido global, en segundos. */
const SCAN_SECONDS = 8;
/** Momento fijo que se muestra con "reducir movimiento". */
const STILL_TIME = 5.2;
/** Eje del barrido global, en el espacio de la cámara (inclinado para verse en 3D). */
const SCAN_AXIS = new THREE.Vector3(0.16, 0.96, 0.24).normalize();

/** Qué escáneres se ven en cada fase: [barrido, meridiano, Gale]. */
const SCAN_MIX: Record<HomePhase, [number, number, number]> = {
  home: [1, 1, 1],
  explore: [0, 0, 0], // el panel del cráter ya trae su propia retícula
  play: [0, 0, 0],
};
const PULSE_COLOR = {
  explore: new THREE.Color("#7BA9A2"),
  play: new THREE.Color("#A59ED0"),
};

type Props = {
  phase: HomePhase;
  reduceMotion: boolean;
  /** Etiqueta HTML (fuera del canvas) que sigue al cráter Gale en pantalla. */
  galeLabel?: React.RefObject<HTMLDivElement | null>;
  /** Pulso de alerta que dispara el shell al cambiar de camino. */
  pulse?: React.RefObject<ScanPulse>;
  /** Intensidad del dithering retro (0 = nada). */
  dither: number;
};

export function Mars({ phase, reduceMotion, galeLabel, pulse, dither }: Props) {
  const outer = useRef<THREE.Group>(null); // posición y escala
  const tilt = useRef<THREE.Group>(null); // inclinación (eje X)
  const inner = useRef<THREE.Group>(null); // giro sobre su eje (Y)
  const started = useRef(false);

  const galeVec = useMemo(() => new THREE.Vector3(...latLonToVector(GALE.latDeg, GALE.lonDeg)), []);
  const face = useMemo(() => faceRotation(GALE.latDeg, GALE.lonDeg), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const centerTmp = useMemo(() => new THREE.Vector3(), []);
  const dirTmp = useMemo(() => new THREE.Vector3(), []);
  const quatTmp = useMemo(() => new THREE.Quaternion(), []);
  const light = useMemo(() => new THREE.Vector3(-0.55, 0.4, 0.75).normalize(), []);
  const mix = useRef(new THREE.Vector3(...SCAN_MIX.home));

  const planetMat = useRef<THREE.ShaderMaterial>(null);
  const shellMat = useRef<THREE.ShaderMaterial>(null);
  const glowMat = useRef<THREE.ShaderMaterial>(null);

  // R3F copia los uniforms al crear cada material: se escriben en cada frame.
  const planetUniforms = useMemo(
    () => ({
      uLight: { value: light },
      uPxR: { value: 500 },
      uGale: { value: galeVec },
      uScanA: { value: new THREE.Vector4(SCAN_AXIS.x, SCAN_AXIS.y, SCAN_AXIS.z, 1) },
      uScanB: { value: new THREE.Vector3(1, 0, 0) },
      uScanC: { value: 0 },
      uMix: { value: new THREE.Vector3(...SCAN_MIX.home) },
      uPulse: { value: -1 },
      uPulseColor: { value: PULSE_COLOR.explore.clone() },
      uDither: { value: 0 },
    }),
    [light, galeVec],
  );
  const shellUniforms = useMemo(
    () => ({
      uScanA: { value: new THREE.Vector4(SCAN_AXIS.x, SCAN_AXIS.y, SCAN_AXIS.z, 1) },
      uScanBView: { value: new THREE.Vector3(1, 0, 0) },
      uMix: { value: new THREE.Vector3(...SCAN_MIX.home) },
    }),
    [],
  );
  const glowUniforms = useMemo(
    () => ({ uLight: { value: light }, uPulse: { value: -1 }, uPulseColor: { value: PULSE_COLOR.explore.clone() } }),
    [light],
  );

  useFrame((state, rawDelta) => {
    const o = outer.current;
    const tl = tilt.current;
    const i = inner.current;
    const pm = planetMat.current;
    if (!o || !tl || !i || !pm) return;

    const dt = Math.min(rawDelta, 0.1);
    const { width, height } = state.viewport;
    const target = computePlanetLayout(phase, { width, height });

    // Arranque: en el primer frame va directo a su lugar, sin animar.
    const snap = reduceMotion || !started.current;
    if (!started.current) {
      started.current = true;
      i.rotation.y = face.y - 0.3; // Gale un poco a la izquierda de la cara visible
    }

    const tiltTarget = phase === "explore" ? face.x : phase === "play" ? PLAY_TILT : HOME_TILT;
    const mixGoal = SCAN_MIX[phase];

    if (snap) {
      o.position.set(...target.position);
      o.scale.setScalar(target.radius);
      tl.rotation.x = tiltTarget;
      mix.current.set(...mixGoal);
    } else {
      easing.damp3(o.position, target.position, SMOOTH, dt);
      easing.damp3(o.scale, [target.radius, target.radius, target.radius], SMOOTH, dt);
      easing.damp(tl.rotation, "x", tiltTarget, SMOOTH, dt);
      easing.damp3(mix.current, mixGoal, 0.3, dt);
    }

    // Giro: en Explorar se frena con Gale de frente; si no, gira lento.
    if (phase === "explore") {
      const y = nearestAngle(i.rotation.y, face.y);
      if (reduceMotion) i.rotation.y = y;
      else easing.damp(i.rotation, "y", y, SMOOTH, dt);
    } else if (!reduceMotion) {
      i.rotation.y += SPIN_SPEED * dt * (phase === "play" ? 0.5 : 1);
    }

    // Escáneres. Con "reducir movimiento" quedan quietos en un momento fijo.
    const t = reduceMotion ? STILL_TIME : state.clock.elapsedTime;
    const sweep = (t % SCAN_SECONDS) / SCAN_SECONDS;
    const scanD = Math.cos(Math.PI * sweep);
    const meridian = (t * Math.PI * 2) / (SCAN_SECONDS * 1.6);
    const scanB = tmp.set(Math.cos(meridian), 0, -Math.sin(meridian));
    const galePulse = (t % 2.6) / 2.6;

    const pu = pm.uniforms;
    pu.uPxR!.value = o.scale.x * state.camera.zoom;
    (pu.uScanA!.value as THREE.Vector4).w = scanD;
    (pu.uScanB!.value as THREE.Vector3).copy(scanB);
    pu.uScanC!.value = galePulse;
    (pu.uMix!.value as THREE.Vector3).copy(mix.current);
    pu.uDither!.value = dither;

    const sm = shellMat.current;
    if (sm) {
      i.getWorldQuaternion(quatTmp);
      (sm.uniforms.uScanA!.value as THREE.Vector4).w = scanD;
      (sm.uniforms.uScanBView!.value as THREE.Vector3).copy(scanB).applyQuaternion(quatTmp);
      (sm.uniforms.uMix!.value as THREE.Vector3).copy(mix.current);
    }

    // Pulso de alerta (sale de Gale y se abre hacia el borde).
    const p = reduceMotion ? -1 : pulseProgress(pulse?.current, performance.now());
    const kind = pulse?.current?.kind ?? "explore";
    pu.uPulse!.value = p;
    (pu.uPulseColor!.value as THREE.Color).copy(PULSE_COLOR[kind]);
    const gm = glowMat.current;
    if (gm) {
      gm.uniforms.uPulse!.value = p;
      (gm.uniforms.uPulseColor!.value as THREE.Color).copy(PULSE_COLOR[kind]);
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
      label.style.opacity = phase === "home" && facing > 0.35 ? "1" : "0";
    }
  });

  return (
    <group ref={outer}>
      {/* Halo de atmósfera y aura, de frente a la cámara y detrás del planeta. */}
      <mesh position={[0, 0, -1.2]} renderOrder={-1}>
        <planeGeometry args={[6, 6]} />
        <shaderMaterial
          ref={glowMat}
          vertexShader={glowVertex}
          fragmentShader={glowFragment}
          uniforms={glowUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* Cáscara de los anillos A y B: se ven por delante y, más tenues, por detrás. */}
      <mesh renderOrder={1}>
        <sphereGeometry args={[1.032, 128, 96]} />
        <shaderMaterial
          ref={shellMat}
          vertexShader={shellVertex}
          fragmentShader={shellFragment}
          uniforms={shellUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <group ref={tilt}>
        <group ref={inner}>
          <mesh>
            <sphereGeometry args={[1, 160, 120]} />
            <shaderMaterial ref={planetMat} vertexShader={planetVertex} fragmentShader={planetFragment} uniforms={planetUniforms} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
