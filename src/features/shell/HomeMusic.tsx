"use client";

import { useEffect, useRef, useState } from "react";

const SRC = "/audio/mars.mp3";
const VOLUME = 0.5;
const FADE_MS = 900;
const KEY = "minimars.music";

/**
 * Tema de fabian en loop mientras se ve el planeta (inicio, cráter, lanzamiento).
 * Se apaga con un fundido al entrar al juego o al explorador. Los navegadores no
 * dejan arrancar audio solo: si se bloquea, arranca con el primer toque o tecla.
 */
export function HomeMusic({ active }: { active: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef(0);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setMuted(window.localStorage.getItem(KEY) === "off");
    setReady(true);
    return () => {
      cancelAnimationFrame(fade.current);
      audio.current?.pause();
    };
  }, []);

  const on = ready && active && !muted;

  useEffect(() => {
    if (!ready) return;
    if (on && !audio.current) {
      const a = new Audio(SRC);
      a.loop = true;
      a.preload = "auto";
      a.volume = 0;
      audio.current = a;
    }
    const a = audio.current;
    if (!a) return;

    const target = on ? VOLUME : 0;
    const from = a.volume;
    const t0 = performance.now();
    cancelAnimationFrame(fade.current);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / FADE_MS);
      a.volume = from + (target - from) * k;
      if (k < 1) fade.current = requestAnimationFrame(step);
      else if (!on) a.pause();
    };

    if (!on) {
      fade.current = requestAnimationFrame(step);
      return;
    }

    const unlock = () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      void a.play().then(() => (fade.current = requestAnimationFrame(step))).catch(() => undefined);
    };
    a.play()
      .then(() => (fade.current = requestAnimationFrame(step)))
      .catch(() => {
        window.addEventListener("pointerdown", unlock);
        window.addEventListener("keydown", unlock);
      });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [on, ready]);

  const toggle = () => {
    const next = !muted;
    setMuted(next);
    window.localStorage.setItem(KEY, next ? "off" : "on");
  };

  if (!active) return null;
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={toggle}
      aria-label={muted ? "Activar música" : "Silenciar música"}
      title={muted ? "Activar música" : "Silenciar música"}
      className="absolute right-6 top-6 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-void/60 text-muted transition-colors hover:text-ink landscape:right-[8.3vw] landscape:top-7"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path d="M3 7h3l4-3v10l-4-3H3z" fill="currentColor" />
        {muted ? (
          <path d="M12.5 7l4 4M16.5 7l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        ) : (
          <path d="M12.5 6.5a3.5 3.5 0 0 1 0 5M14.5 4.5a6.5 6.5 0 0 1 0 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}
