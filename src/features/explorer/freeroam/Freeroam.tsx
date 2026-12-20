"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { createFreeroam } from "./engine";
import "./freeroam.css";

type Props = { onBack: () => void; onSector: () => void; start?: "globe" | "route" };

/**
 * Explorar en modo libre: Marte entero → cráter Gale → ruta real de Curiosity.
 * De cerca usa imágenes (HiRISE/CTX) y relieve (DTM HiRISE) reales de /explorar/real.
 */
export function Freeroam({ onBack, onSector, start = "globe" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const cb = useRef({ onBack, onSector });
  cb.current = { onBack, onSector };

  useEffect(() => {
    if (!ref.current) return;
    return createFreeroam(ref.current, {
      reduceMotion,
      start,
      onBack: () => cb.current.onBack(),
      onSector: () => cb.current.onSector(),
    });
  }, [reduceMotion, start]);

  return <div ref={ref} className="absolute inset-0" />;
}
