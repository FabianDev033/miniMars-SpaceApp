"use client";

import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { useMemo, useRef } from "react";
import type * as THREE from "three";
import type { HomePhase } from "../phase";
import { RETRO_PIXEL } from "./retro";

/** Generador pseudoaleatorio con semilla: las estrellas quedan siempre iguales. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeStars(count: number, seed: number) {
  const rand = seeded(seed);
  const pos = new Float32Array(count * 3);
  for (let k = 0; k < count; k++) {
    pos[k * 3] = (rand() - 0.5) * 40;
    pos[k * 3 + 1] = (rand() - 0.5) * 26;
    pos[k * 3 + 2] = -20;
  }
  return pos;
}

type Props = { phase: HomePhase; reduceMotion: boolean };

export function Starfield({ phase, reduceMotion }: Props) {
  const group = useRef<THREE.Group>(null);
  const small = useMemo(() => makeStars(260, 7), []);
  const big = useMemo(() => makeStars(40, 99), []);

  useFrame((state, rawDelta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(rawDelta, 0.1);
    const y = phase === "play" ? state.viewport.height * 0.08 : 0;
    const s = phase === "explore" ? 1.25 : 1;
    if (reduceMotion) {
      g.position.y = y;
      g.scale.setScalar(s);
    } else {
      easing.damp(g.position, "y", y, 0.42, dt);
      easing.damp3(g.scale, [s, s, 1], 0.42, dt);
    }
  });

  // El tamaño se multiplica por el pixelRatio (1 / RETRO_PIXEL): quedan de 1 y 2 pixeles retro.
  return (
    <group ref={group}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[small, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#D9D6E8" size={RETRO_PIXEL} sizeAttenuation={false} transparent opacity={0.5} depthWrite={false} />
      </points>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[big, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ECEAF4" size={RETRO_PIXEL * 2} sizeAttenuation={false} transparent opacity={0.75} depthWrite={false} />
      </points>
    </group>
  );
}
