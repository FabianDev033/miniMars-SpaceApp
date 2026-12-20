import { useEffect, useRef, useState } from "react";
import type { RunState } from "~/domain/game/engine";
import { type WorldPoint, easeInOut, nodeWorld } from "./terrain/view";

/** Lo que tarda la caminata de un lugar al siguiente. */
export const WALK_MS = 1100;

type Walk = { from: WorldPoint; to: WorldPoint; t: number };

/**
 * El motor mueve al jugador de golpe; acá se anima la caminata para la cámara.
 * Mientras dura, `walking` es true y la pantalla espera para mostrar el evento.
 */
export function useWalk(run: RunState, reduceMotion: boolean) {
  const [walk, setWalk] = useState<Walk | null>(null);
  const prev = useRef({ seed: run.seed, at: run.at });

  useEffect(() => {
    const before = prev.current;
    prev.current = { seed: run.seed, at: run.at };
    if (before.seed !== run.seed || before.at === run.at || reduceMotion) {
      setWalk(null);
      return;
    }
    const from = nodeWorld(run.map.nodes[before.at]!);
    const to = nodeWorld(run.map.nodes[run.at]!);
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / WALK_MS);
      setWalk(t >= 1 ? null : { from, to, t });
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setWalk({ from, to, t: 0 });
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run.seed, run.at, run.map, reduceMotion]);

  const here = nodeWorld(run.map.nodes[run.at]!);
  if (!walk) return { player: here, walking: false, progress: 1 };
  const k = easeInOut(walk.t);
  return {
    player: { x: walk.from.x + (walk.to.x - walk.from.x) * k, d: walk.from.d + (walk.to.d - walk.from.d) * k },
    walking: true,
    progress: k,
  };
}
