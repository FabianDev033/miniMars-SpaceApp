"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { EventOption } from "~/domain/game/events";
import { DiceTray, type TrayState } from "./Dice";
import { EventPanel, TIER_STYLE } from "./EventPanel";
import { GameHud } from "./GameHud";
import { roverHint } from "./hints";
import { RoverBubble, TUTORIAL } from "./RoverBubble";
import { RunResult } from "./RunResult";
import { TerrainOverlay } from "./terrain/TerrainOverlay";
import { MAX_FOG } from "./terrain/terrainShader";
import { cameraFor, makeView, nodeWorld } from "./terrain/view";
import { useRun } from "./useRun";
import { useWalk } from "./useWalk";

const TerrainScene = dynamic(() => import("./terrain/TerrainScene"), { ssr: false });

const TUTORIAL_KEY = "minimars.tutorial.v1";
const ROLL_MS = 900;

type Props = { onExit: () => void; webgl: boolean };

/** Una salida vista desde el casco: el terreno en 3D, balizas encima y el HUD del visor. */
export function GameScreen({ onExit, webgl }: Props) {
  const { run, move, choose, ack, goBack, restart } = useRun();
  const reduceMotion = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 900 });
  const [pending, setPending] = useState<EventOption | null>(null);
  const [rolling, setRolling] = useState(false);
  const [tutorial, setTutorial] = useState<number | null>(null);
  const timer = useRef(0);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(TUTORIAL_KEY)) setTutorial(0);
    } catch {
      setTutorial(0);
    }
    return () => window.clearTimeout(timer.current);
  }, []);

  const endTutorial = useCallback(() => {
    setTutorial(null);
    try {
      window.localStorage.setItem(TUTORIAL_KEY, "1");
    } catch {
      /* sin almacenamiento: se vuelve a mostrar la próxima vez */
    }
  }, []);

  const view = useMemo(() => makeView(size.w, size.h), [size]);
  const { player, walking, progress } = useWalk(run, reduceMotion);
  const camD = cameraFor(player.d);
  const fog = useMemo(
    () =>
      Object.values(run.map.nodes)
        .filter((n) => n.kind === "niebla" && !run.path.includes(n.id))
        .slice(0, MAX_FOG)
        .map((n) => nodeWorld(n)),
    [run.map, run.path],
  );

  const onChoose = (o: EventOption) => {
    if (o.roll) setPending(o);
    else choose(o.id);
  };
  const onRoll = () => {
    if (!pending || rolling) return;
    setRolling(true);
    timer.current = window.setTimeout(
      () => {
        setRolling(false);
        choose(pending.id);
      },
      reduceMotion ? 0 : ROLL_MS,
    );
  };
  const onAck = () => {
    setPending(null);
    ack();
  };
  const onRestart = () => {
    setPending(null);
    restart();
  };

  const over = (run.status === "returned" || run.status === "rescued") && !walking;
  const showEvent = run.status === "event" && !walking;
  const res = run.resolution;
  let tray: TrayState | null = null;
  if (showEvent && pending?.roll) {
    const bonus = (pending.roll.bonus ?? 0) + run.streak;
    if (res?.roll) tray = { kind: "done", dice: res.roll.dice, bonus: res.roll.bonus, total: res.roll.total, color: TIER_STYLE[res.outcome.tier].color };
    else tray = rolling ? { kind: "rolling", bonus } : { kind: "ready", good: pending.roll.good, bonus };
  }
  const exploring = run.status === "exploring" && !walking;

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden bg-void">
      <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(#0B0C16 0%, #0B0C16 16%, #3A1F1E 28%, #2A1715 28.2%, #140D12 100%)" }} />
      {webgl && <TerrainScene view={view} camD={camD} fog={fog} />}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 mix-blend-multiply"
        style={{ background: "repeating-linear-gradient(to bottom, rgba(11,12,22,0) 0px, rgba(11,12,22,0) 2px, rgba(11,12,22,0.16) 3px)" }}
      />

      <TerrainOverlay view={view} run={run} camD={camD} player={player} walking={walking} progress={progress} onMove={move} />

      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 75% 70% at 45% 50%, rgba(6,7,13,0) 60%, rgba(6,7,13,.7) 100%)" }} />

      <GameHud
        run={run}
        canReturn={exploring && run.at !== run.map.baseId}
        onReturn={goBack}
        onExit={onExit}
        onHelp={() => exploring && setTutorial(0)}
      />

      {showEvent && <EventPanel run={run} pending={pending} onChoose={onChoose} onAck={onAck} />}

      <AnimatePresence>
        {tray && (
          <motion.div
            key="tray"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-10 -translate-x-1/2"
            style={{ left: Math.min(Math.max(view.cx, 240), size.w - 240) }}
          >
            <DiceTray state={tray} onRoll={onRoll} />
          </motion.div>
        )}
      </AnimatePresence>

      {exploring && (
        <RoverBubble
          step={tutorial}
          hint={roverHint(run)}
          onNext={() => (tutorial !== null && tutorial < TUTORIAL.length - 1 ? setTutorial(tutorial + 1) : endTutorial())}
          onSkip={endTutorial}
        />
      )}

      <AnimatePresence>{over && <RunResult key={run.seed} run={run} onAgain={onRestart} onExit={onExit} />}</AnimatePresence>
    </div>
  );
}
