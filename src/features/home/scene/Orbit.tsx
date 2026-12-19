"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

type Props = {
  /** Opacidad animada desde Mars (1 en el home, 0 en las otras fases). */
  opacity: React.RefObject<{ value: number }>;
  reduceMotion: boolean;
};

const RADIUS = 1.34;
/** Una vuelta del satélite cada 40 s. */
const SPEED = (Math.PI * 2) / 40;

/**
 * Una órbita inclinada con un satélite chiquito. Pasa por delante y por detrás
 * del planeta (la esfera la tapa), y eso es lo que más vende el volumen.
 */
export function Orbit({ opacity, reduceMotion }: Props) {
  const sat = useRef<THREE.Mesh>(null);
  const lineMat = useRef<THREE.LineBasicMaterial>(null);
  const satMat = useRef<THREE.MeshBasicMaterial>(null);
  const angle = useRef(2.2);

  const geometry = useMemo(() => {
    const pts = new THREE.EllipseCurve(0, 0, RADIUS, RADIUS, 0, Math.PI * 2).getPoints(256);
    return new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)));
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    if (!reduceMotion) angle.current += SPEED * dt;
    const a = angle.current;
    sat.current?.position.set(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, 0);
    const o = opacity.current?.value ?? 1;
    if (lineMat.current) {
      lineMat.current.opacity = 0.55 * o;
      lineMat.current.visible = o > 0.01;
    }
    if (satMat.current) {
      satMat.current.opacity = o;
      satMat.current.visible = o > 0.01;
    }
  });

  return (
    <group rotation={[1.22, 0.32, 0.18]}>
      <lineLoop geometry={geometry}>
        <lineBasicMaterial ref={lineMat} color="#5A5F86" transparent depthWrite={false} toneMapped={false} />
      </lineLoop>
      <mesh ref={sat}>
        <sphereGeometry args={[0.012, 16, 12]} />
        <meshBasicMaterial ref={satMat} color="#ECEAF4" transparent toneMapped={false} />
      </mesh>
    </group>
  );
}
