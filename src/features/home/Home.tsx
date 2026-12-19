"use client";

import { MotionConfig, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { MarsFallback } from "./MarsFallback";
import { HomeOverlay } from "./overlay/HomeOverlay";
import type { HomePhase } from "./phase";

const HomeScene = dynamic(() => import("./scene/HomeScene"), { ssr: false });

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Home() {
  const [phase, setPhase] = useState<HomePhase>("home");
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const galeLabel = useRef<HTMLDivElement>(null);

  useEffect(() => setWebgl(supportsWebGL()), []);

  const goHome = useCallback(() => setPhase("home"), []);

  // Escape vuelve al inicio desde Explorar o Jugar.
  useEffect(() => {
    if (phase === "home") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") goHome();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, goHome]);

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-dvh w-full overflow-hidden bg-void text-ink">
        {webgl === true && <HomeScene phase={phase} reduceMotion={reduceMotion} galeLabel={galeLabel} />}
        {webgl === true && (
          <div
            ref={galeLabel}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-500"
          >
            <div className="ml-12 -translate-y-1/2 whitespace-nowrap rounded-xl border border-line bg-void/90 px-3.5 py-2.5">
              <div className="font-display text-[15px] font-semibold text-ink">Cráter Gale</div>
              <div className="text-xs text-muted">donde camina Curiosity</div>
            </div>
          </div>
        )}
        {webgl === false && <MarsFallback phase={phase} />}
        <HomeOverlay
          phase={phase}
          reduceMotion={reduceMotion}
          onExplore={() => setPhase("explore")}
          onPlay={() => setPhase("play")}
          onBack={goHome}
        />
      </main>
    </MotionConfig>
  );
}
