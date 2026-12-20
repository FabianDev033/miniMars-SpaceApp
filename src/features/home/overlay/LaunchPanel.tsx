"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { Button } from "../../ui/Button";

type Props = { onBack: () => void; onContinue: () => void };

/** Antes de la primera salida: el hábitat "carga" y recién ahí se puede seguir. */
export function LaunchPanel({ onBack, onContinue }: Props) {
  const reduceMotion = useReducedMotion() ?? false;
  const [ready, setReady] = useState(reduceMotion);

  return (
    <div className="absolute inset-x-0 top-[19vh] flex flex-col items-center gap-4 px-6 text-center">
      <p className="text-xs uppercase tracking-[0.16em] text-[#C4BFE6]">Modo juego</p>
      <h2 className="font-display text-[clamp(56px,6.1vw,88px)] font-bold leading-none tracking-[-0.02em]">Salida 1</h2>
      <p className="text-[17px] text-soft">Sector boxwork · Mount Sharp</p>
      <div
        className="mt-4 h-1.5 w-[260px] overflow-hidden rounded-full bg-[#23263A]"
        role="progressbar"
        aria-label="Preparando el hábitat"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={ready ? 100 : undefined}
      >
        <motion.div
          className="h-full bg-lilac"
          initial={{ width: reduceMotion ? "100%" : "0%" }}
          animate={{ width: "100%" }}
          transition={{ delay: reduceMotion ? 0 : 1.1, duration: reduceMotion ? 0 : 1.4, ease: [0.65, 0, 0.35, 1] }}
          onAnimationComplete={() => setReady(true)}
        />
      </div>
      <p className="text-[13px] text-muted" aria-live="polite">
        {ready ? "Hábitat listo. Tanque lleno: 10 burbujas de oxígeno." : "Preparando el hábitat…"}
      </p>
      <div className="mt-4 flex gap-2.5">
        <Button className="bg-void" onClick={onBack}>
          Volver
        </Button>
        <Button tone="lilac" disabled={!ready} onClick={onContinue}>
          Salir a la EVA →
        </Button>
      </div>
    </div>
  );
}
