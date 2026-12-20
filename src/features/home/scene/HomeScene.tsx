"use client";

import { Canvas } from "@react-three/fiber";
import type { HomePhase } from "../phase";
import { Mars } from "./Mars";
import type { ScanPulse } from "./pulse";
import { RETRO_DITHER, RETRO_PIXEL } from "./retro";
import { Starfield } from "./Starfield";

type Props = {
  phase: HomePhase;
  reduceMotion: boolean;
  galeLabel?: React.RefObject<HTMLDivElement | null>;
  pulse?: React.RefObject<ScanPulse>;
};

/**
 * Escena 3D del home. Cámara ortográfica: el tamaño visible en unidades del
 * mundo es el tamaño en píxeles / zoom, así el layout se calcula sin perspectiva.
 * Se dibuja a baja resolución a propósito (ver `retro.ts`).
 */
export default function HomeScene({ phase, reduceMotion, galeLabel, pulse }: Props) {
  return (
    <Canvas
      className="!absolute inset-0"
      style={{ imageRendering: "pixelated" }}
      orthographic
      camera={{ zoom: 100, position: [0, 0, 100], near: 0.1, far: 1000 }}
      dpr={1 / RETRO_PIXEL}
      flat
      gl={{ antialias: false }}
      aria-hidden
    >
      <color attach="background" args={["#0B0C16"]} />
      <Starfield phase={phase} reduceMotion={reduceMotion} />
      <Mars phase={phase} reduceMotion={reduceMotion} galeLabel={galeLabel} pulse={pulse} dither={RETRO_DITHER} />
    </Canvas>
  );
}
