"use client";

import { AnimatePresence } from "framer-motion";
import { GameHud } from "./GameHud";
import { EventPanel } from "./EventPanel";
import { RunMap } from "./RunMap";
import { RunResult } from "./RunResult";
import { useRun } from "./useRun";

type Props = { onExit: () => void };

/** Una salida: HUD arriba, mapa de caminos y el panel del evento. */
export function GameScreen({ onExit }: Props) {
  const { run, move, choose, ack, goBack, restart } = useRun();
  const over = run.status === "returned" || run.status === "rescued";

  return (
    <div className="absolute inset-0 flex flex-col">
      <GameHud run={run} onReturn={goBack} onExit={onExit} />
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:overflow-hidden">
        <RunMap run={run} onMove={move} />
        <EventPanel run={run} onChoose={choose} onAck={ack} onMove={move} />
      </div>
      <AnimatePresence>{over && <RunResult key={run.seed} run={run} onAgain={restart} onExit={onExit} />}</AnimatePresence>
    </div>
  );
}
