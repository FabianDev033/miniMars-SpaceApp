"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { HomePhase } from "../phase";
import { ExplorePanel } from "./ExplorePanel";
import { Hero } from "./Hero";
import { PlayPanel } from "./PlayPanel";

type Props = {
  phase: HomePhase;
  reduceMotion: boolean;
  onExplore: () => void;
  onPlay: () => void;
  onBack: () => void;
};

/**
 * La interfaz encima del 3D. Cada pantalla entra cuando el planeta ya casi
 * llegó a su lugar (≈1 s) y sale enseguida al cambiar de fase.
 */
export function HomeOverlay({ phase, reduceMotion, onExplore, onPlay, onBack }: Props) {
  const enterDelay = reduceMotion ? 0 : 1;
  const fade = {
    initial: { opacity: 0, y: reduceMotion ? 0 : 12 },
    animate: { opacity: 1, y: 0, transition: { delay: enterDelay, duration: reduceMotion ? 0 : 0.5 } },
    exit: { opacity: 0, transition: { duration: reduceMotion ? 0 : 0.3 } },
  };

  return (
    <div className="pointer-events-none absolute inset-0">
      <AnimatePresence mode="sync" initial={false}>
        {phase === "home" && (
          <motion.div key="home" className="absolute inset-0" {...fade} initial={{ opacity: 0, x: reduceMotion ? 0 : -24 }} animate={{ opacity: 1, x: 0, transition: { delay: reduceMotion ? 0 : 0.9, duration: reduceMotion ? 0 : 0.5 } }} exit={{ opacity: 0, x: reduceMotion ? 0 : -24, transition: { duration: reduceMotion ? 0 : 0.45 } }}>
            <Hero onExplore={onExplore} onPlay={onPlay} />
          </motion.div>
        )}
        {phase === "explore" && (
          <motion.div key="explore" className="absolute inset-0" {...fade}>
            <ExplorePanel onBack={onBack} />
          </motion.div>
        )}
        {phase === "play" && (
          <motion.div key="play" className="absolute inset-0" {...fade}>
            <PlayPanel onBack={onBack} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
