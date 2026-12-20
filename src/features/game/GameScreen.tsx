"use client";

import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type RunConfig, type RunState, atBoss, bank as bankRun, canRoll, leaveStop, returnCost, roll as rollRun, summarize } from "~/domain/game/engine";
import { type Levels, type Progress, type Settled, TRIPS, settle } from "~/domain/game/progress";
import { FACES, KINDS, REFUGE_REFILL, type StopKind, type Tier, faceColor } from "~/domain/game/rules";
import { PHOTO_POOL } from "~/data/photos";
import { Dust, type ToastMsg, Toast, burst } from "./Fx";
import { GameHud } from "./GameHud";
import { FACE_MOOD, type Mood, SAY, mapHint, pick } from "./hints";
import { Icon } from "./icons";
import { RoverBubble } from "./RoverBubble";
import { clearRun, loadRun, storeRun } from "./savedRun";
import { Album } from "./Album";
import { HelpSheet, PhotoCard, ResumeSheet, RunResult } from "./Sheets";
import { type Rolling, StopPanel } from "./StopPanel";
import { sfx } from "./sfx";
import { TerrainOverlay } from "./terrain/TerrainOverlay";
import { MAX_FOG, MAX_SPOTS } from "./terrain/terrainShader";
import { cameraFor, makeView, nodeWorld } from "./terrain/view";
import { addPhoto, useProfile } from "./useProfile";
import { useRun } from "./useRun";
import { useWalk } from "./useWalk";
import { daytimeFor, devilsFor } from "./terrain/daytime";
import "./game.css";

import type { Burst, Spot } from "./terrain/TerrainScene";
const TerrainScene = dynamic(() => import("./terrain/TerrainScene"), { ssr: false });

/** Cómo reacciona el suelo a cada calidad (ver uBurst en terrainShader). */
const GROUND_KIND: Record<Tier, number> = { malo: 1, comun: 2.6, raro: 3, epico: 3.5, legendario: 4 };
/** Suelo propio de cada tipo de lugar (ver uSpot en terrainShader). */
const SPOT_KIND: Partial<Record<string, number>> = { cresta: 1, ciencia: 2, niebla: 3, refugio: 4, objetivo: 5, jefe: 5 };
const ROLL_MS = 1000;
const TENSE_MS = 2400;

type Props = {
  onExit: () => void;
  /** Volver al hangar (al terminar o al descartar una salida guardada). */
  onHangar: () => void;
  webgl: boolean;
  trip: number;
  levels: Levels;
  progress: Progress;
  /** Se cobra la salida terminada. */
  onSettle: (p: Progress) => void;
};

/** Una salida vista desde el casco: caminás entre balizas, tirás el dado y decidís si arriesgar o guardar. */
export function GameScreen({ onExit, onHangar, webgl, trip, levels, progress: prog, onSettle }: Props) {
  const { run, move, roll, bank, leave, goBack, restart, load } = useRun(trip, levels);
  const { profile, ready, update } = useProfile();
  const reduceMotion = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 900 });
  const [rolling, setRolling] = useState<Rolling | null>(null);
  const [groundFx, setGroundFx] = useState<Burst | null>(null);
  const [photo, setPhoto] = useState<{ id: string; isNew: boolean } | null>(null);
  const [sheet, setSheet] = useState<"help" | "album" | null>(null);
  const [rover, setRover] = useState<{ text: string; mood: Mood }>(() => ({ text: trip === 0 && prog.done.length === 0 ? SAY.start[0]! : `${TRIPS[trip]!.name}. ${TRIPS[trip]!.intro}`, mood: "ok" }));
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [settled, setSettled] = useState<Settled | null>(null);
  /* Lo que traías antes de un rescate, para decir cuánto se perdió. */
  const carried = useRef(0);
  if (run.status !== "rescued") carried.current = run.bag + run.pot;
  const timer = useRef(0);
  /* Salida guardada: se ofrece retomarla; hasta decidir, no se pisa. */
  const [saved, setSaved] = useState<RunState | null>(null);
  const decided = useRef(false);
  const resumed = useRef(false);

  const say = (text: string, mood: Mood = "ok") => setRover({ text, mood });
  const showToast = (text: string, color: string, icon?: ToastMsg["icon"]) => setToast({ id: Date.now() + Math.random(), text, color, icon });
  const flash = (cls: "shake") => {
    const el = root.current;
    if (!el || reduceMotion) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const s = loadRun();
    if (s) setSaved(s.run);
    else decided.current = true;
  }, []);

  /* Cada cambio de la salida queda guardado; al terminar, se borra. */
  useEffect(() => {
    if (decided.current) storeRun(run);
  }, [run]);

  useEffect(() => {
    if (ready && !profile.seenHelp) setSheet("help");
  }, [ready, profile.seenHelp]);

  const config = useMemo<RunConfig>(() => ({ photoPool: PHOTO_POOL, owned: profile.album }), [profile.album]);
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

  const spots = useMemo<Spot[]>(
    () =>
      Object.values(run.map.nodes)
        .filter((n) => SPOT_KIND[n.kind])
        .slice(0, MAX_SPOTS)
        .map((n) => ({ ...nodeWorld(n), kind: SPOT_KIND[n.kind]! })),
    [run.map],
  );

  /* Balanceo del casco: respira quieto y se mece al caminar. */
  const walkState = useRef({ walking: false, progress: 1 });
  walkState.current = { walking, progress };
  const walkingRef = useRef(false);
  walkingRef.current = walking;
  useEffect(() => {
    const el = world.current;
    if (!el || reduceMotion) {
      if (el) el.style.transform = "";
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      const t = now / 1000;
      const { walking: w, progress: p } = walkState.current;
      const bob = w ? Math.sin(p * Math.PI * 4) ** 2 * Math.sin(p * Math.PI) : 0;
      const y = Math.sin(t * 0.7) * 2 + bob * 7;
      const x = Math.sin(t * 0.37) * 3 + (w ? Math.sin(p * Math.PI * 4) * 3 : 0);
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(1.02)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduceMotion]);

  /* Pasos mientras se camina. */
  const step = walking ? Math.floor(progress * 4) : -1;
  useEffect(() => {
    if (step >= 0 && step < 4) sfx.step();
  }, [step]);

  /* Al llegar a una baliza: el rover la presenta o recargás en el refugio. */
  const arrived = useRef({ seed: run.seed, at: run.at });
  useEffect(() => {
    if (walking) return;
    const prev = arrived.current;
    arrived.current = { seed: run.seed, at: run.at };
    if (prev.seed !== run.seed) {
      if (resumed.current) {
        resumed.current = false;
        say("¡Volviste! Seguimos donde quedamos.", "happy");
      } else setRover(run.trip === 0 && prog.done.length === 0 ? mapHint(run, "start") : { text: `${TRIPS[run.trip]!.name}. ${TRIPS[run.trip]!.intro}`, mood: "ok" });
      return;
    }
    if (prev.at === run.at) return;
    const kind = run.map.nodes[run.at]!.kind;
    const spare = run.o2 - returnCost(run);
    if (spare >= 0 && spare <= 1 && kind !== "refugio") window.setTimeout(() => sfx.lowO2(), 450);
    if (run.status === "stop") say(KINDS[kind as StopKind].arrive, kind === "niebla" || kind === "jefe" ? "worry" : "ok");
    else if (kind === "refugio" && run.status === "map") {
      sfx.refill();
      showToast(`+${REFUGE_REFILL}`, "#9FCBC4", "bubble");
      setRover(mapHint(run, "refill"));
    }
  }, [walking, run]);

  /* Cuando cae el dado: sonido, color, estrellitas, comentario y foto. */
  const lastRoll = useRef(run.roll);
  const photosSeen = useRef(run.photos.length);
  useEffect(() => {
    if (run.roll === lastRoll.current) return;
    lastRoll.current = run.roll;
    if (run.photos.length < photosSeen.current) photosSeen.current = 0;
    if (!run.roll) return;
    const { face, shielded, won } = run.roll;
    const f = FACES[face];
    const color = faceColor(face);
    const at = run.map.nodes[run.at];
    if (at && !shielded) {
      const w = nodeWorld(at);
      setGroundFx({ ...w, kind: face === "boom" ? 1 : face === "oops" ? 2 : GROUND_KIND[f.tier], color, at: performance.now() });
    }
    const die = root.current?.querySelector(".diebtn") ?? null;
    const boss = atBoss(run);
    if (shielded) {
      sfx.shield();
      say(pick(SAY.shield), "happy");
      showToast("Escudo", "#9FCBC4", "shield");
    } else sfx.land(f.tier, face);
    if (won) {
      say(pick(SAY.bosswin), "happy");
      window.setTimeout(() => sfx.end(true), 300);
      flash("shake");
      burst(die, "#F6C453", 30);
      showToast("¡Tormenta vencida!", "#F6C453", "star");
    } else if (!shielded) say(pick(boss && face === "boom" ? SAY.bossboom : SAY[face]), FACE_MOOD[face]);
    if (shielded || won) {
      /* nada más: el escudo paró el polvo o ya se mostró la victoria */
    } else if (face === "boom") {
      flash("shake");
      showToast(boss ? "¡Polvo! −1" : "¡Polvo!", color, "boom");
    } else if (face === "oops") {
      flash("shake");
      showToast("−1", color, "bubble");
    }
    else if (face === "x2") {
      showToast("×2", color, "star");
      burst(die, color, 24);
    } else {
      showToast(`+${f.stars}`, color, "star");
      burst(die, color, (f.stars + (face === "photo" ? 4 : 0)) * 3);
    }
    if (run.photos.length > photosSeen.current) {
      const id = run.photos[run.photos.length - 1]!;
      photosSeen.current = run.photos.length;
      const isNew = !profile.album.includes(id);
      update((p) => addPhoto(p, id));
      window.setTimeout(() => {
        sfx.flip();
        setPhoto({ id, isNew });
      }, reduceMotion ? 0 : 550);
    }
  }, [run.roll]);

  const over = (run.status === "returned" || run.status === "rescued") && !walking && !rolling;
  const ended = useRef<number | null>(null);
  useEffect(() => {
    if (!over || ended.current === run.seed) return;
    ended.current = run.seed;
    const sum = summarize(run);
    const res = settle(prog, run.trip, sum.kind, sum.stars, carried.current);
    setSettled(res);
    onSettle(res.progress);
    update((p) => ({ ...p, runs: p.runs + 1, record: Math.max(p.record, sum.stars) }));
    sfx.end(run.status !== "rescued");
    setRover(run.status === "rescued" ? { text: "Perdón por el remolque. La próxima guardamos antes.", mood: "worry" } : { text: "Linda salida. ¿Otra?", mood: "happy" });
  }, [over, run, prog, onSettle, update]);

  const onRoll = useCallback(() => {
    if (!canRoll(run) || rolling || photo) return;
    const next = rollRun(run, config);
    if (!next.roll) return;
    const tense = Boolean(KINDS[run.map.nodes[run.at]!.kind as StopKind].hidden);
    setRolling({ index: next.roll.index, face: next.roll.face, tense });
    if (tense) {
      sfx.heart();
      root.current?.classList.add("tense");
      say(pick(SAY.fogroll), "worry");
    } else {
      sfx.roll();
      if (run.roll) say(pick(SAY.reroll), "worry");
    }
    timer.current = window.setTimeout(
      () => {
        root.current?.classList.remove("tense");
        setRolling(null);
        roll(config);
      },
      reduceMotion ? 0 : tense ? TENSE_MS : ROLL_MS,
    );
  }, [run, rolling, photo, config, roll, reduceMotion]);

  const onBank = () => {
    if (run.pot) {
      sfx.bank();
      showToast("a la mochila", "#E3C99C", "star");
    }
    setRover(mapHint(bankRun(run), "bank"));
    bank();
  };
  const onLeave = () => {
    setRover(mapHint(leaveStop(run), "boom"));
    leave();
  };
  const onMove = (id: string) => {
    sfx.move();
    move(id);
  };
  const onRestart = () => {
    setPhoto(null);
    restart();
  };
  const onResume = () => {
    if (!saved) return;
    lastRoll.current = saved.roll;
    photosSeen.current = saved.photos.length;
    resumed.current = true;
    decided.current = true;
    setSaved(null);
    load(saved);
  };
  const onFresh = () => {
    clearRun();
    decided.current = true;
    setSaved(null);
    onHangar();
  };
  const toggleSound = () => {
    const on = !profile.sound;
    update((p) => ({ ...p, sound: on }));
    if (on) window.setTimeout(() => sfx.on(), 0);
  };

  const daytime = daytimeFor(run.seed);
  /* Clima: remolinos en algunas salidas; tormenta en el Paso del viento y, fuerte, frente al jefe. */
  const storm = atBoss(run) ? 1 : TRIPS[run.trip]?.name === "Paso del viento" ? 0.55 : 0;
  const weather = useMemo(() => ({ devils: devilsFor(run.seed) ? 1 : 0, storm }), [run.seed, storm]);
  const showStop = run.status === "stop" && !walking;
  const canReturn = run.status === "map" && !walking && run.at !== run.map.baseId;
  const steps = returnCost(run);

  return (
    <div ref={root} className="mg absolute inset-0 overflow-hidden bg-void">
      <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(#0B0C16 0%, #0B0C16 16%, #3A1F1E 28%, #2A1715 28.2%, #140D12 100%)" }} />
      <div ref={world} className="world">
        {webgl && <TerrainScene view={view} camD={camD} fog={fog} daytime={daytime} burst={groundFx} spots={spots} weather={weather} animate={!reduceMotion} />}
        <Dust walking={walkingRef} paused={reduceMotion} />
        <div
          aria-hidden
          className="pointer-events-none mix-blend-multiply"
          style={{ background: "repeating-linear-gradient(to bottom, rgba(11,12,22,0) 0px, rgba(11,12,22,0) 2px, rgba(11,12,22,0.16) 3px)" }}
        />
        <TerrainOverlay view={view} run={run} camD={camD} player={player} walking={walking} progress={progress} onMove={onMove} onPreview={setPreview} />
      </div>
      <div aria-hidden className="vig pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 75% 70% at 45% 50%, rgba(6,7,13,0) 60%, rgba(6,7,13,.7) 100%)" }} />

      <GameHud
        run={run}
        previewing={preview !== null && run.status === "map"}
        albumCount={profile.album.length}
        albumFresh={profile.fresh.length > 0}
        sound={profile.sound}
        onToggleSound={toggleSound}
        onAlbum={() => {
          sfx.tap();
          setSheet("album");
        }}
        onHelp={() => {
          sfx.tap();
          setSheet("help");
        }}
        onExit={onExit}
      />

      {showStop && <StopPanel run={run} rolling={rolling} photoWait={photo !== null} onRoll={onRoll} onBank={onBank} onLeave={onLeave} />}

      <Toast msg={toast} />

      <RoverBubble text={rover.text} mood={rover.mood}>
        {canReturn && (
          <button
            type="button"
            onClick={goBack}
            autoFocus={run.at === run.map.goalId}
            className={`pointer-events-auto mt-2.5 flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 text-[13.5px] font-semibold ${run.o2 >= steps ? "border-[#9FCBC4] bg-[#9FCBC4] text-void hover:bg-[#B4DAD4]" : "border-white/[.24] hover:border-white/50 hover:bg-white/[.04]"}`}
          >
            {run.o2 >= steps ? (
              <>
                Volver a la base · {steps} <Icon name="bubble" size={16} />
              </>
            ) : (
              "Pedir rescate"
            )}
          </button>
        )}
      </RoverBubble>

      {photo && <PhotoCard id={photo.id} isNew={photo.isNew} onClose={() => setPhoto(null)} />}
      {over && !photo && <RunResult key={run.seed} run={run} settled={settled} onAgain={onRestart} onHangar={onHangar} />}
      {sheet === "help" && (
        <HelpSheet
          onClose={() => {
            setSheet(null);
            if (!profile.seenHelp) update((p) => ({ ...p, seenHelp: true }));
          }}
        />
      )}
      {saved && sheet === null && <ResumeSheet run={saved} onResume={onResume} onFresh={onFresh} />}
      {sheet === "album" && <Album profile={profile} onSeen={(id) => update((p) => ({ ...p, fresh: p.fresh.filter((f) => f !== id) }))} onClose={() => setSheet(null)} />}
    </div>
  );
}
