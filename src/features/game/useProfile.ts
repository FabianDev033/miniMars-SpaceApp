"use client";

import { useCallback, useEffect, useState } from "react";
import { PHOTO_BY_ID } from "~/data/photos";
import { setSoundEnabled } from "./sfx";

/**
 * Lo que queda entre salidas en este navegador: el álbum, el récord, el
 * sonido y si ya viste la ayuda. Sin almacenamiento, el juego anda igual.
 */
const KEY = "minimars.game.v2";

export type Found = { n: number; run: number };

export type Profile = {
  /** Fotos del álbum, en el orden en que salieron. */
  album: string[];
  /** Cuántas veces salió cada foto y en qué salida la primera vez. */
  found: Record<string, Found>;
  /** Fotos que todavía no miraste en el álbum. */
  fresh: string[];
  /** Salidas terminadas. */
  runs: number;
  record: number;
  sound: boolean;
  seenHelp: boolean;
};
const EMPTY: Profile = { album: [], found: {}, fresh: [], runs: 0, record: 0, sound: true, seenHelp: false };

function load(): Profile {
  try {
    const raw = window.localStorage.getItem(KEY);
    const p: Profile = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Profile>) } : EMPTY;
    /* Fotos que ya no existen (cambió la colección) se dejan afuera. */
    const known = (id: string) => PHOTO_BY_ID[id] !== undefined;
    return { ...p, album: p.album.filter(known), fresh: p.fresh.filter(known) };
  } catch {
    return EMPTY;
  }
}

/** Suma una foto ganada: al álbum si es nueva, y siempre a la cuenta. */
export function addPhoto(p: Profile, id: string): Profile {
  const had = p.found[id];
  const isNew = !p.album.includes(id);
  return {
    ...p,
    album: isNew ? [...p.album, id] : p.album,
    fresh: isNew ? [...p.fresh, id] : p.fresh,
    found: { ...p.found, [id]: { n: (had?.n ?? 0) + 1, run: had?.run ?? p.runs + 1 } },
  };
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
