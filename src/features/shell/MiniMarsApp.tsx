"use client";

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExploreScreen } from "../explorer/ExploreScreen";
import { GameRoot } from "../game/GameRoot";
import { MarsFallback } from "../home/MarsFallback";
import { CraterPanel } from "../home/overlay/CraterPanel";
import { Hero } from "../home/overlay/Hero";
import { LaunchPanel } from "../home/overlay/LaunchPanel";
import { type AlertKind, ScanAlert } from "../home/overlay/ScanAlert";
import type { ScanPulse } from "../home/scene/pulse";
import { HomeMusic } from "./HomeMusic";
import { ALERT_HOLD_MS, ALERT_LEAD_MS, type Screen, alertFor, dimFor, enterDelay, parentOf, sceneFor } from "./screens";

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
  const pulse = useRef<ScanPulse>({ start: -1, kind: "explore" });
  const [alert, setAlert] = useState<AlertKind | null>(null);
  const pending = useRef(false);
  const timers = useRef<number[]>([]);
  const { screen } = nav;
  const phase = sceneFor[screen];
  const screenRef = useRef(screen);
  screenRef.current = screen;

  useEffect(() => setWebgl(supportsWebGL()), []);

  // Explorar es pesado (shaders + imágenes reales): se precarga mientras se ve el home.
  useEffect(() => {
    if (webgl !== true) return;
    const id = window.setTimeout(() => void import("../explorer/freeroam/engine").then((m) => m.prewarmFreeroam()), 2500);
    return () => window.clearTimeout(id);
  }, [webgl]);

  // En el juego y en el explorador el terreno tapa todo: el planeta deja de dibujarse cuando termina el fundido.
  const [homeHidden, setHomeHidden] = useState(false);
  useEffect(() => {
    if (screen !== "game" && screen !== "explorer") return setHomeHidden(false);
    const id = window.setTimeout(() => setHomeHidden(true), 1500);
    return () => window.clearTimeout(id);
  }, [screen]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const go = useCallback(
    (to: Screen) => {
      if (pending.current) return;
      const kind = alertFor(screenRef.current, to);
      const navigate = () =>
        setNav((cur) => (cur.screen === to ? cur : { screen: to, delay: enterDelay(cur.screen, to) }));
      if (!kind) return navigate();

      // Alerta + pulso del escáner; recién después el planeta hace zoom.
      setAlert(kind);
      pulse.current = { start: performance.now(), kind };
      const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
      later(() => setAlert(null), ALERT_HOLD_MS);
      if (reduceMotion || !webgl) return navigate();
      pending.current = true;
      later(() => {
        pending.current = false;
        navigate();
      }, ALERT_LEAD_MS);
    },
    [reduceMotion, webgl],
  );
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
        {webgl === true && !homeHidden && <HomeScene phase={phase} reduceMotion={reduceMotion} galeLabel={galeLabel} pulse={pulse} />}
        {webgl === true && (
          // Scanlines muy suaves sobre la escena (parte del retro sutil).
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-multiply"
            style={{
              background:
                "repeating-linear-gradient(to bottom, rgba(11,12,22,0) 0px, rgba(11,12,22,0) 2px, rgba(11,12,22,0.16) 3px)",
            }}
          />
        )}
        {webgl === false && <MarsFallback phase={phase} />}

        {webgl === true && (
          <div ref={galeLabel} aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-500">
            <div className="ml-24 -translate-y-1/2 whitespace-nowrap rounded-xl border border-line bg-void/90 px-3.5 py-2.5">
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
            {screen === "home" && <Hero onExplore={() => go("explorer")} onPlay={() => go("launch")} />}
            {screen === "crater" && <CraterPanel onBack={back} onEnter={() => go("explorer")} />}
            {screen === "explorer" && <ExploreScreen onBack={back} onPlay={() => go("launch")} webgl={webgl === true} />}
            {screen === "launch" && <LaunchPanel onBack={back} onContinue={() => go("game")} />}
            {screen === "game" && <GameRoot onExit={() => go("home")} webgl={webgl === true} />}
          </motion.div>
        </AnimatePresence>

        <HomeMusic active={screen !== "game" && screen !== "explorer"} />
        <ScanAlert kind={alert} />
      </main>
    </MotionConfig>
  );
}
