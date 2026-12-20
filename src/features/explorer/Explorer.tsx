"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import type { TelemetryRecord } from "~/types/mission";
import { Button } from "../ui/Button";
import type { SceneState } from "./SectorScene";
import { SectorMap } from "./SectorMap";
import { type Basis, DIST_MAX, DIST_MIN, OVERVIEW, PITCH_MAX, PITCH_MIN, focusOn, ground, project, stopWorld } from "./sector";
import { ORIGIN_COLOR, ORIGIN_LABEL, STOPS, type Stop, formatValue } from "./stops";

const SectorScene = dynamic(() => import("./SectorScene"), { ssr: false });

type Props = { onBack: () => void; onPlay: () => void; webgl: boolean };

const TEAL = "#9FCBC4";
const LILAC = "#C4BFE6";
const ROSE = "#E3A9B6";
const stopColor = (s: Stop) => (s.excluded ? ROSE : s.historic ? TEAL : LILAC);

function Datum({ record }: { record: TelemetryRecord }) {
  const value = formatValue(record);
  const long = typeof record.valor === "string";
  return (
    <li className="flex flex-col gap-0.5 border-t border-line py-3 first:border-t-0">
      <span className="text-[12px] text-muted">{record.nombre}</span>
      {value === null ? (
        <span className="text-[14px] text-faint">
          Sin dato{record.notaCobertura ? <span className="block text-[12px] leading-snug">{record.notaCobertura}</span> : null}
        </span>
      ) : (
        <span className={long ? "text-[14px] leading-snug text-ink" : "font-display text-[21px] font-semibold leading-tight text-ink"}>{value}</span>
      )}
      <span className="text-[12px] text-faint">
        <b className={`font-semibold ${ORIGIN_COLOR[record.clasificacion]}`}>● {ORIGIN_LABEL[record.clasificacion]}</b> · {record.instrumento}
      </span>
    </li>
  );
}

function Photo({ stop }: { stop: Stop }) {
  return (
    <figure className="relative -mx-5 aspect-video overflow-hidden bg-[#0E0F1C]">
      <Image
        src={stop.photo.src}
        alt={stop.photo.alt}
        fill
        sizes="400px"
        className={stop.photo.width < 600 ? "object-contain" : "object-cover"}
        priority
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "repeating-linear-gradient(to bottom, rgba(11,12,22,0) 0px, rgba(11,12,22,0) 2px, rgba(11,12,22,0.22) 3px)" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 h-2/5 bg-gradient-to-b from-transparent via-[#9FCBC4]/20 to-transparent"
        initial={{ top: "-40%" }}
        animate={{ top: "100%", transition: { duration: 1, ease: "easeOut" } }}
      />
      <figcaption className="absolute bottom-2.5 left-2.5 rounded-lg bg-void/85 px-2.5 py-1 text-[12px] text-soft">
        Foto real · {stop.photo.credit}
      </figcaption>
    </figure>
  );
}

function Overview({ onSelect }: { onSelect: (i: number) => void }) {
  const cover = STOPS.find((s) => s.kind === "Parada científica") ?? STOPS[0]!;
  return (
    <>
      <Photo stop={cover} />
      <p className="mt-4 text-[12px] text-muted">Cráter Gale · ladera de Mount Sharp</p>
      <h2 className="font-display text-[24px] font-bold leading-tight">Una red de crestas minerales</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-soft">
        Hace miles de millones de años el agua se filtró por grietas de esta roca y dejó minerales que hoy resisten el viento. Curiosity recorrió este
        sector. Elegí una parada para ver su foto y lo que midió.
      </p>
      <ol className="mt-3">
        {STOPS.map((s, i) => (
          <li key={s.id} className="border-t border-line first:border-t-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              className="flex w-full items-center gap-3 rounded-lg py-3 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-display text-[13px] font-semibold"
                style={{ borderColor: s.excluded ? ROSE : "#343852", color: s.excluded ? ROSE : undefined }}
              >
                {s.number}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-medium">{s.title}</span>
                <span className="block text-[12px] text-muted">{s.kind}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        <span><b className={ORIGIN_COLOR.medido}>● Medido</b> por Curiosity</span>
        <span><b className={ORIGIN_COLOR.derivado}>● Derivado</b> de mapas</span>
        <span><b className={ORIGIN_COLOR.simulado}>● Simulado</b></span>
      </p>
    </>
  );
}

function StopDetail({ stop }: { stop: Stop }) {
  const [tab, setTab] = useState(0);
  const group = stop.groups[tab] ?? stop.groups[0]!;
  return (
    <>
      <Photo stop={stop} />
      <p className={`mt-4 text-[12px] ${stop.excluded ? "text-[#E3A9B6]" : "text-muted"}`}>
        Parada {stop.number} · {stop.kind}
      </p>
      <h2 className="font-display text-[24px] font-bold leading-tight">{stop.title}</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-soft">{stop.description}</p>
      <dl className="my-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-line px-3 py-2">
          <dt className="text-[12px] text-muted">Elevación</dt>
          <dd className="font-display text-[18px] font-semibold">{stop.elevation.toLocaleString("es-AR")} m</dd>
        </div>
        <div className="rounded-xl border border-line px-3 py-2">
          <dt className="text-[12px] text-muted">Pendiente</dt>
          <dd className={`font-display text-[18px] font-semibold ${stop.slope > 22 ? "text-[#E3A9B6]" : ""}`}>{stop.slope.toLocaleString("es-AR")}°</dd>
        </div>
      </dl>
      <div role="tablist" className="flex gap-1 rounded-xl border border-line p-1">
        {stop.groups.map((g, i) => (
          <button
            key={g.title}
            type="button"
            role="tab"
            aria-selected={i === tab}
            onClick={() => setTab(i)}
            className={`h-9 flex-1 rounded-lg text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${i === tab ? "bg-[#1C1E30] text-ink" : "text-muted hover:text-ink"}`}
          >
            {g.title}
          </button>
        ))}
      </div>
      <ul className="mt-1">
        {group.records.map((r) => (
          <Datum key={r.id} record={r} />
        ))}
      </ul>
    </>
  );
}

/**
 * Explorador del sector boxwork: el terreno en 3D visto desde un dron, con la
 * ruta de Curiosity y las 4 paradas del dataset. Al elegir una, la cámara vuela
 * hasta ahí y el panel muestra la foto real y sus datos (medidos, derivados o simulados).
 */
export function Explorer({ onBack, onPlay, webgl }: Props) {
  const reduceMotion = useReducedMotion() ?? false;
  const [sel, setSel] = useState(-1);
  const scene = useRef<SceneState>({ cam: { ...OVERVIEW }, goal: { ...OVERVIEW }, sel: -1, pulseAt: -1 });
  const beacons = useRef<(HTMLDivElement | null)[]>([]);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [hint, setHint] = useState(true);

  const select = useCallback((i: number) => {
    const s = scene.current;
    s.sel = i;
    if (i < 0) s.goal = { ...s.goal, ...OVERVIEW, yaw: s.goal.yaw };
    else {
      s.goal = focusOn(STOPS[i]!, s.goal);
      s.pulseAt = performance.now();
    }
    setSel(i);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cur = scene.current.sel;
      if (e.key === "ArrowRight") select(Math.min(STOPS.length - 1, cur + 1));
      if (e.key === "ArrowLeft") select(Math.max(-1, cur - 1));
      // Escape primero vuelve a la vista general; recién ahí sale al cráter.
      if (e.key === "Escape" && cur >= 0) {
        e.preventDefault();
        select(-1);
      }
    };
    // En captura, para ganarle al Escape de la app (que vuelve al cráter).
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [select]);

  const onFrame = useCallback((b: Basis) => {
    const cur = scene.current.sel;
    STOPS.forEach((s, i) => {
      const el = beacons.current[i];
      if (!el) return;
      const w = stopWorld(s);
      const gy = ground(w.x, w.z);
      const base = project(b, w.x, gy, w.z);
      const top = project(b, w.x, gy + 0.14, w.z);
      if (!base || !top) {
        el.style.display = "none";
        return;
      }
      el.style.display = "";
      el.style.transform = `translate(${base.x.toFixed(1)}px, ${base.y.toFixed(1)}px)`;
      el.style.zIndex = String(1000 - Math.round(base.depth * 100));
      el.style.setProperty("--pole", `${Math.max(14, base.y - top.y).toFixed(1)}px`);
      el.dataset.state = cur === i ? "sel" : "idle";
    });
  }, []);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, yaw: scene.current.goal.yaw, pitch: scene.current.goal.pitch };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHint(false);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const g = scene.current.goal;
    g.yaw = d.yaw + (e.clientX - d.x) * 0.005;
    g.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, d.pitch + (e.clientY - d.y) * 0.004));
  };
  const onUp = () => {
    drag.current = null;
  };

  // La rueda acerca y aleja (listener nativo para poder cancelar el scroll).
  const surface = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const g = scene.current.goal;
      g.dist = Math.min(DIST_MAX, Math.max(DIST_MIN, g.dist * Math.exp(e.deltaY * 0.001)));
      setHint(false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [webgl]);

  const stop = sel >= 0 ? STOPS[sel] : undefined;

  return (
    <div className="absolute inset-0 overflow-hidden">
      {webgl ? (
        <>
          <div
            ref={surface}
            className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <SectorScene state={scene} animate={!reduceMotion} onFrame={onFrame} />
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(ellipse 80% 75% at 38% 50%, rgba(6,7,13,0) 55%, rgba(6,7,13,.75) 100%)" }}
          />
          <div className="pointer-events-none absolute inset-0">
            {STOPS.map((s, i) => (
              <div
                key={s.id}
                ref={(el) => {
                  beacons.current[i] = el;
                }}
                className="group/b absolute left-0 top-0 h-0 w-0"
                style={{ display: "none" }}
                data-state="idle"
              >
                <div className="absolute -left-px w-0.5" style={{ top: "calc(var(--pole) * -1)", height: "var(--pole)", background: `linear-gradient(${stopColor(s)}, transparent)` }} />
                <button
                  type="button"
                  onClick={() => select(i)}
                  aria-label={`Parada ${s.number}: ${s.title}`}
                  className="pointer-events-auto absolute flex -translate-x-1/2 -translate-y-full items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] bg-void/90 p-1 transition-shadow hover:bg-[#171a2c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink group-data-[state=sel]/b:pr-3 group-data-[state=sel]/b:shadow-[0_0_0_6px_rgba(159,203,196,.14),0_0_28px_rgba(159,203,196,.35)]"
                  style={{ top: "calc(var(--pole) * -1)", borderColor: stopColor(s) }}
                >
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full font-display text-[13px] font-semibold text-void" style={{ background: stopColor(s) }}>
                    {s.number}
                  </span>
                  <span className="hidden text-[13px] font-medium group-hover/b:inline group-data-[state=sel]/b:inline">{s.title}</span>
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="absolute inset-y-0 left-0 right-0 flex items-center px-6 min-[821px]:right-[420px]">
          <div className="mx-auto w-full max-w-[640px]">
            <SectorMap stops={STOPS} selectedId={stop?.id ?? ""} onSelect={(id) => select(STOPS.findIndex((s) => s.id === id))} />
          </div>
        </div>
      )}

      <header className="pointer-events-none absolute left-6 top-5 flex items-center gap-4">
        <Button onClick={onBack} aria-label="Volver al cráter Gale" className="pointer-events-auto !h-10 bg-void/80 !px-4 !text-[14px]">
          ← Cráter Gale
        </Button>
        <div>
          <p className="text-[12px] text-[#9FCBC4]">Explorar</p>
          <h1 className="font-display text-[22px] font-semibold leading-tight [text-shadow:0_2px_12px_#0B0C16]">Sector boxwork · Mount Sharp</h1>
        </div>
      </header>
      {webgl && (
        <p
          className="pointer-events-none absolute left-6 top-[86px] text-[12px] text-muted transition-opacity duration-700 [text-shadow:0_1px_6px_#0B0C16] max-[820px]:hidden"
          style={{ opacity: hint ? 1 : 0 }}
        >
          Arrastrá para girar · rueda para acercar · ← → para cambiar de parada
        </p>
      )}

      <div className="absolute bottom-5 left-6 flex flex-col gap-2.5 max-[820px]:bottom-auto max-[820px]:left-3 max-[820px]:top-20">
        <div className="flex gap-1.5" role="group" aria-label="Paradas">
          <button
            type="button"
            onClick={() => select(-1)}
            aria-pressed={sel < 0}
            className={`h-10 rounded-xl border px-3 text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${sel < 0 ? "border-ink bg-ink text-void" : "border-line-strong bg-void/80 text-muted hover:text-ink"}`}
          >
            Todo el sector
          </button>
          {STOPS.map((s, i) => {
            const active = i === sel;
            const color = s.excluded ? ROSE : undefined;
            return (
              <button
                key={s.id}
                type="button"
                title={s.title}
                onClick={() => select(i)}
                aria-pressed={active}
                className={`h-10 min-w-10 rounded-xl border px-3 font-display text-[13px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${active ? "text-void" : "border-line-strong bg-void/80 text-muted hover:text-ink"}`}
                style={active ? { background: color ?? "#ECEAF4", borderColor: color ?? "#ECEAF4" } : { color }}
              >
                {s.number}
              </button>
            );
          })}
        </div>
        {webgl && (
          <p className="flex gap-3.5 text-[12px] text-muted [text-shadow:0_1px_6px_#0B0C16]">
            <span className="flex items-center gap-1.5"><span className="w-4 border-t-2" style={{ borderColor: TEAL }} />Ruta de Curiosity</span>
            <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: LILAC }} />Desvío simulado</span>
            <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: ROSE }} />Zona excluida</span>
          </p>
        )}
      </div>

      <aside
        aria-live="polite"
        className="absolute bottom-5 right-5 top-5 flex w-[400px] flex-col overflow-hidden rounded-[20px] border border-line bg-[#0B0D17]/90 backdrop-blur-md max-[820px]:left-3 max-[820px]:right-3 max-[820px]:top-auto max-[820px]:h-[52vh] max-[820px]:w-auto"
      >
        <div className="flex-1 overflow-y-auto px-5 pb-4 [scrollbar-color:#343852_transparent] [scrollbar-width:thin]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={stop?.id ?? "overview"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.3 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            >
              {stop ? <StopDetail stop={stop} /> : <Overview onSelect={select} />}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex flex-col gap-2.5 border-t border-line px-5 pb-[18px] pt-3.5">
          <div className="flex gap-2">
            <Button onClick={() => select(Math.max(0, sel - 1))} disabled={sel <= 0} className="!h-10 flex-1 !text-[14px]">
              ← Anterior
            </Button>
            <Button onClick={() => select(Math.min(STOPS.length - 1, sel + 1))} disabled={sel === STOPS.length - 1} className="!h-10 flex-1 !text-[14px]">
              {sel < 0 ? "Recorrer →" : "Siguiente →"}
            </Button>
          </div>
          <Button tone="lilac" className="!h-11 w-full !text-[14px]" onClick={onPlay}>
            Jugar una salida acá →
          </Button>
        </div>
      </aside>
    </div>
  );
}
