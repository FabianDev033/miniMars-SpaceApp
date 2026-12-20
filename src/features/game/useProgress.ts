"use client";

import { useCallback, useEffect, useState } from "react";
import { NEW_PROGRESS, NO_LEVELS, type Progress, TRIPS } from "~/domain/game/progress";

/** Créditos, mejoras y salidas abiertas, en este navegador. Sin almacenamiento, dura hasta cerrar la pestaña. */
const KEY = "minimars.game.progress";

function load(): Progress {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return NEW_PROGRESS;
    const p = { ...NEW_PROGRESS, ...(JSON.parse(raw) as Partial<Progress>) };
    const max = TRIPS.length - 1;
    return { ...p, levels: { ...NO_LEVELS, ...p.levels }, unlocked: Math.min(max, Math.max(0, p.unlocked)), selected: Math.min(max, Math.max(0, p.selected)) };
  } catch {
    return NEW_PROGRESS;
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress | null>(null);
  useEffect(() => setProgress(load()), []);
  const save = useCallback((p: Progress) => {
    setProgress(p);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* sin almacenamiento */
    }
  }, []);
  return { progress: progress ?? NEW_PROGRESS, ready: progress !== null, save };
}
