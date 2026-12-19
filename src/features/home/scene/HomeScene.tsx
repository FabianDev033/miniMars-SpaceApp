"use client";

import { Canvas } from "@react-three/fiber";
import type { HomePhase } from "../phase";
import { Mars } from "./Mars";
import { Starfield } from "./Starfield";

type Props = {
  phase: HomePhase;
  reduceMotion: boolean;
  galeLabel?: React.RefObject<HTMLDivElement | null>;
};

/**
 * Escena 3D del home. Cámara ortográfica: el tamaño visible en unidades del
 * mundo es el tamaño en píxeles / zoom, así el layout se calcula sin perspectiva.
 */
export default function HomeScene({ phase, reduceMotion, galeLabel }: Props) {
  return (
    <Canvas
      className="!absolute inset-0"
      orthographic
      camera={{ zoom: 100, position: [0, 0, 100], near: 0.1, far: 1000 }}
      dpr={[1, 2]}
      flat
      gl={{ antialias: true }}
      aria-hidden
    >
      <color attach="background" args={["#0B0C16"]} />
      <Starfield phase={phase} reduceMotion={reduceMotion} />
      <Mars phase={phase} reduceMotion={reduceMotion} galeLabel={galeLabel} />
    </Canvas>
  );
}
