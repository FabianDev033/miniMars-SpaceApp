"use client";

import { useEffect, useState } from "react";
import { GameScreen } from "./GameScreen";
import { Hangar } from "./hangar/Hangar";
import { loadRun } from "./savedRun";
import { useProgress } from "./useProgress";

type Props = { onExit: () => void; webgl: boolean };

/**
 * Jugar: el hangar entre salidas y la salida en sí. Si quedó una salida a
 * medias, se entra directo a ella para ofrecer retomarla.
 */
export function GameRoot({ onExit, webgl }: Props) {
  const { progress, ready, save } = useProgress();
  const [mode, setMode] = useState<"loading" | "hangar" | "run">("loading");
  const [trip, setTrip] = useState(0);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    if (!ready || mode !== "loading") return;
    setMode(loadRun() ? "run" : "hangar");
  }, [ready, mode]);

  if (mode === "loading") return <div className="absolute inset-0 bg-void" />;
  if (mode === "hangar")
    return (
      <Hangar
        progress={progress}
        onChange={save}
        onExit={onExit}
        webgl={webgl}
        onStart={(t) => {
          setTrip(t);
          setRunKey((k) => k + 1);
          setMode("run");
        }}
      />
    );
  return (
    <GameScreen
      key={runKey}
      trip={trip}
      levels={progress.levels}
      progress={progress}
      onSettle={save}
      onHangar={() => setMode("hangar")}
      onExit={onExit}
      webgl={webgl}
    />
  );
}
