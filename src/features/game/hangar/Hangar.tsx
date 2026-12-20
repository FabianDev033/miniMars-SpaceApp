"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { MAX_LEVEL, type Progress, TRIPS, UPGRADES, type UpgradeId, buy, canBuy } from "~/domain/game/progress";
import { Album } from "../Album";
import { type Mood, pick } from "../hints";
import { Icon } from "../icons";
import { EYES } from "../RoverBubble";
import { sfx } from "../sfx";
import { useProfile } from "../useProfile";
import { type Focus, TAGS, project, useHangarGl } from "./useHangarGl";
import "./hangar.css";

type Props = {
  progress: Progress;
  onChange: (p: Progress) => void;
  onStart: (trip: number) => void;
  onExit: () => void;
  webgl: boolean;
};

const SAY: Record<UpgradeId, string[]> = {
  tank: ["Tanque nuevo. Ahora respirás con tranquilidad. Bueno, con más.", "Más aire, más paseo."],
  boots: ["Botas nuevas. Volver a casa ya no duele tanto.", "Con esas suelas volvés silbando."],
  visor: ["Visor nuevo. La niebla ya no te miente tanto.", "Ahora ves un poquito a través de la niebla."],
  shield: ["Escudo puesto. El polvo que venga, que venga.", "Placas nuevas. Me siento un tanque. Un tanque lindo."],
  tune: ["Afiné el dado. Shh, no le digas a nadie.", "Dado más amable. Sigue siendo un dado, ojo."],
  cam: ["Cámara HD. Las fotos van a salir de museo.", "Lente nuevo. Prometo no sacarme selfies. Mentira."],
};
const GROUP = { 1: "Traje", 2: "Rover" } as const;
const INTRO = {
  1: "Tu traje. Más aire, mejores botas y un visor que ve a través de la niebla.",
  2: "Yo. Bueno, mis partes. Escudo, dado afinado y cámara HD.",
} as const;

function Diff({ d, boss }: { d: number; boss?: boolean }) {
  return (
    <span className={`diff ${boss ? "boss" : ""}`} role="img" aria-label={`Dificultad ${d} de 6`}>
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <i key={i} className={i <= d ? "on" : ""} />
      ))}
    </span>
  );
}

/** El hangar entre salidas: tocás el traje o el rover para ver y comprar sus mejoras, y elegís la próxima salida. */
export function Hangar({ progress: p, onChange, onStart, onExit, webgl }: Props) {
  const reduce = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLButtonElement | null)[]>([]);
  const [focus, setFocus] = useState<Focus>(0);
  const [hi, setHi] = useState(-1);
  const [flash, setFlash] = useState(0);
  const [rover, setRover] = useState<{ text: string; mood: Mood }>(() => ({
    text:
      p.unlocked === 0 && p.done.length === 0
        ? "Bienvenido al hangar. Elegí una salida abajo. Lo que juntes afuera son créditos: tocá el traje o a mí para ver las mejoras."
        : pick(["De vuelta en casa. ¿Mejoramos algo antes de salir?", "Acá estamos. Yo cargo baterías, vos elegí.", "Hangar limpio, rover listo. Casi."]),
    mood: "ok",
  }));
  const back = useRef<HTMLButtonElement>(null);
  const { profile, update } = useProfile();
  const [album, setAlbum] = useState(false);
  const albumOpen = useRef(false);
  albumOpen.current = album;
  const go = useRef<HTMLButtonElement>(null);

  useHangarGl({
    canvas,
    levels: p.levels,
    focus,
    hi,
    flash,
    animate: !reduce,
    onFrame: (cam) => {
      const cv = canvas.current;
      if (!cv) return;
      TAGS.forEach((t, i) => {
        const el = tags.current[i];
        if (!el) return;
        const q = project(cam, t, cv.clientWidth, cv.clientHeight);
        el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
      });
    },
  });

  const open = (f: Focus) => {
    sfx.move();
    setFocus(f);
    setHi(-1);
    if (f) setRover({ text: INTRO[f], mood: "happy" });
  };
  useEffect(() => {
    (focus ? back : go).current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && focus && !albumOpen.current) open(0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const sel = Math.min(p.selected, p.unlocked);
  const trip = TRIPS[sel]!;
  const count = (g: string) => UPGRADES.filter((u) => u.group === g).reduce((a, u) => a + p.levels[u.id], 0);

  const onBuy = (i: number) => {
    const u = UPGRADES[i]!;
    if (!canBuy(p, u.id)) return;
    onChange(buy(p, u.id));
    sfx.upgrade();
    setHi(i);
    setFlash((n) => n + 1);
    setRover({ text: pick(SAY[u.id]), mood: "happy" });
  };

  return (
    <div className={`hgr absolute inset-0 overflow-hidden bg-void ${focus ? "focus" : ""}`}>
      {webgl ? (
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" style={{ imageRendering: "pixelated" }} />
      ) : (
        <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 40%, #1A1A2C, #0B0C16 70%)" }} />
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-multiply" style={{ background: "repeating-linear-gradient(to bottom, rgba(11,12,22,0) 0px, rgba(11,12,22,0) 2px, rgba(11,12,22,0.16) 3px)" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 75% 70% at 45% 50%, rgba(6,7,13,0) 60%, rgba(6,7,13,.7) 100%)" }} />

      <header className="hg-top">
        <button type="button" onClick={onExit} className="eyebrow hover:text-ink" aria-label="Salir al inicio">
          MINIMARS · BASE CRÁTER GALE
        </button>
        <h1>Hangar</h1>
        <div className="hg-say" aria-live="polite">
          <span className="rf">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9FCBC4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="4" y="7.5" width="16" height="9" rx="2.5" />
              {EYES[rover.mood]}
              <path d="M12 7.5V5M10 4h4M7 19.5a1.3 1.3 0 1 0 0 .01M17 19.5a1.3 1.3 0 1 0 0 .01" />
            </svg>
          </span>
          <span>{rover.text}</span>
        </div>
      </header>

      <div className="hg-cred" title="Las estrellas que trajiste a la base">
        <b>
          <Icon name="star" size={22} />
          {p.credits}
        </b>
        <small>créditos de misión</small>
        <button type="button" className="hg-album" onClick={() => setAlbum(true)} tabIndex={focus ? -1 : 0} aria-label={`Álbum, ${profile.album.length} fotos${profile.fresh.length ? ", hay nuevas" : ""}`}>
          <Icon name="photo" size={18} />
          Álbum · {profile.album.length}
          {profile.fresh.length > 0 && <i aria-hidden />}
        </button>
      </div>

      {([1, 2] as const).map((f, i) => (
        <button
          key={f}
          ref={(el) => {
            tags.current[i] = el;
          }}
          type="button"
          className="hot"
          style={webgl ? undefined : { transform: `translate(${f === 1 ? "38vw" : "62vw"}, 40vh)` }}
          onClick={() => open(f)}
          tabIndex={focus ? -1 : 0}
        >
          <b>{GROUP[f]}</b>
          <small>Mejoras {count(GROUP[f])} de 6</small>
        </button>
      ))}

      <aside className="hg-panel upg" aria-label={focus ? `Mejoras del ${GROUP[focus].toLowerCase()}` : undefined} aria-hidden={!focus}>
        {focus !== 0 && (
          <>
            <div className="up-top">
              <div>
                <button ref={back} type="button" className="up-back" onClick={() => open(0)}>
                  <Icon name="back" size={14} /> Hangar
                </button>
                <h2>{GROUP[focus]}</h2>
              </div>
              <div className="cred">
                <b>
                  <Icon name="star" size={20} />
                  {p.credits}
                </b>
                <small>créditos de misión</small>
              </div>
            </div>
            <div className="py-2">
              {UPGRADES.map((u, i) => {
                if (u.group !== GROUP[focus]) return null;
                const l = p.levels[u.id];
                const max = l >= MAX_LEVEL;
                const cost = u.cost[l] ?? 0;
                return (
                  <div key={u.id} className={`up l${l}`} onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(-1)}>
                    <span className="ic">
                      <Icon name={u.id} size={20} />
                    </span>
                    <div className="up-h">
                      <span className="nm">{u.name}</span>
                      <span className="lvl" role="img" aria-label={`Nivel ${l} de ${MAX_LEVEL}`}>
                        <i className={l >= 1 ? "on" : ""} />
                        <i className={l >= 2 ? "on" : ""} />
                      </span>
                    </div>
                    <p>{max ? u.levels[1] : u.levels[l]}</p>
                    {max ? (
                      <span className="maxed">Completa</span>
                    ) : (
                      <button type="button" className="buy" disabled={!canBuy(p, u.id)} onFocus={() => setHi(i)} onClick={() => onBuy(i)} aria-label={`Mejorar ${u.name} por ${cost} créditos`}>
                        <Icon name="star" size={13} />
                        {cost}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="up-foot">Si te rescatan, perdés lo de esa salida. Lo que traés a la base queda.</div>
          </>
        )}
      </aside>

      <section className="hg-panel trips" aria-label="Salidas" aria-hidden={focus !== 0}>
        <div className="trip-list">
          {TRIPS.map((t, i) => {
            const locked = i > p.unlocked;
            const done = p.done.includes(i);
            return (
              <button
                key={t.name}
                type="button"
                className={`trip ${i === sel ? "sel" : ""} ${locked ? "lock" : ""}`}
                disabled={locked}
                aria-pressed={i === sel}
                tabIndex={focus ? -1 : 0}
                onClick={() => {
                  sfx.move();
                  onChange({ ...p, selected: i });
                }}
              >
                <span className="num">{String(i + 1).padStart(2, "0")}</span>
                <span className="nm">{locked ? "Bloqueada" : t.name}</span>
                <span className="st">
                  {locked ? (
                    <Icon name="lock" size={12} />
                  ) : done ? (
                    <>
                      <Icon name="check" size={12} /> récord {p.best[i] ?? 0}
                    </>
                  ) : (
                    <Diff d={t.diff} boss={t.boss} />
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="trip-info">
          <div>
            <div className="eyebrow">{trip.place.toUpperCase()}</div>
            <h2>
              {trip.name} <Diff d={trip.diff} boss={trip.boss} />
            </h2>
            <p>{trip.intro}</p>
          </div>
          <dl>
            <div>
              <dt>Tramos</dt>
              <dd>{trip.layers + 1}</dd>
            </div>
            <div>
              <dt>Refugios</dt>
              <dd>{trip.refuge.length}</dd>
            </div>
            <div>
              <dt>Premio</dt>
              <dd>+{trip.bonus}</dd>
            </div>
            <div>
              <dt>Récord</dt>
              <dd>{p.best[sel] ?? "—"}</dd>
            </div>
          </dl>
          <button ref={go} type="button" className="go-trip" tabIndex={focus ? -1 : 0} onClick={() => onStart(sel)}>
            Salir de la base
          </button>
        </div>
      </section>
      {album && <Album profile={profile} onSeen={(id) => update((q) => ({ ...q, fresh: q.fresh.filter((f) => f !== id) }))} onClose={() => setAlbum(false)} />}
    </div>
  );
}
