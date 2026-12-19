"use client";

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Explorer } from "../explorer/Explorer";
import { GameScreen } from "../game/GameScreen";
import { MarsFallback } from "../home/MarsFallback";
import { CraterPanel } from "../home/overlay/CraterPanel";
import { Hero } from "../home/overlay/Hero";
import { LaunchPanel } from "../home/overlay/LaunchPanel";
import { type Screen, dimFor, enterDelay, parentOf, sceneFor } from "./screens";

const HomeScene = dynamic(() => import("../home/scene/HomeScene"), { ssr: false });

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

type Nav = { screen: Screen; delay: number };

export function MiniMarsApp() {
  const [nav, setNav] = useState<Nav>({ screen: "home", delay: 0 });
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const galeLabel = useRef<HTMLDivElement>(null);
  const { screen } = nav;
  const phase = sceneFor[screen];

  useEffect(() => setWebgl(supportsWebGL()), []);

  const go = useCallback((to: Screen) => {
    setNav((cur) => (cur.screen === to ? cur : { screen: to, delay: enterDelay(cur.screen, to) }));
  }, []);
  const back = useCallback(() => go(parentOf[screen]), [go, screen]);

  // Escape vuelve un nivel. Las pantallas con su propio teclado lo dejan pasar.
  useEffect(() => {
    if (parentOf[screen] === screen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, back]);

  const delay = reduceMotion ? 0 : nav.delay;
  const motionProps = {
    initial: { opacity: 0, y: reduceMotion ? 0 : 12 },
    animate: { opacity: 1, y: 0, transition: { delay, duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] as const } },
    exit: { opacity: 0, transition: { duration: reduceMotion ? 0 : 0.28 } },
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-dvh w-full overflow-hidden bg-void text-ink">
        {webgl === true && <HomeScene phase={phase} reduceMotion={reduceMotion} galeLabel={galeLabel} />}
        {webgl === false && <MarsFallback phase={phase} />}

        {webgl === true && (
          <div ref={galeLabel} aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-500">
            <div className="ml-12 -translate-y-1/2 whitespace-nowrap rounded-xl border border-line bg-void/90 px-3.5 py-2.5">
              <div className="font-display text-[15px] font-semibold text-ink">Cráter Gale</div>
              <div className="text-xs text-muted">donde camina Curiosity</div>
            </div>
          </div>
        )}

        {/* Oscurece el planeta detrás de las pantallas con mucho contenido. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-void transition-opacity duration-700"
          style={{ opacity: dimFor[screen] }}
        />

        <AnimatePresence mode="sync" initial={false}>
          <motion.div key={screen} className="absolute inset-0" {...motionProps}>
            {screen === "home" && <Hero onExplore={() => go("crater")} onPlay={() => go("launch")} />}
            {screen === "crater" && <CraterPanel onBack={back} onEnter={() => go("explorer")} />}
            {screen === "explorer" && <Explorer onBack={back} onPlay={() => go("launch")} />}
            {screen === "launch" && <LaunchPanel onBack={back} onContinue={() => go("game")} />}
            {screen === "game" && <GameScreen onExit={() => go("home")} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
