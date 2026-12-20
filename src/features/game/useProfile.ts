"use client";

import { useCallback, useEffect, useState } from "react";
import { setSoundEnabled } from "./sfx";

/**
 * Lo que queda entre salidas en este navegador: el álbum, el récord, el
 * sonido y si ya viste la ayuda. Sin almacenamiento, el juego anda igual.
 */
const KEY = "minimars.game.v2";

export type Profile = { album: string[]; record: number; sound: boolean; seenHelp: boolean };
const EMPTY: Profile = { album: [], record: 0, sound: true, seenHelp: false };

function load(): Profile {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Profile>) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const p = load();
    setSoundEnabled(p.sound);
    setProfile(p);
  }, []);

  const update = useCallback((change: (p: Profile) => Profile) => {
    setProfile((prev) => {
      const next = change(prev ?? EMPTY);
      setSoundEnabled(next.sound);
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* sin almacenamiento: dura hasta cerrar la pestaña */
      }
      return next;
    });
  }, []);

  return { profile: profile ?? EMPTY, ready: profile !== null, update };
}
