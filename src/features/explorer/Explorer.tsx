"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { TelemetryRecord } from "~/types/mission";
import { Button } from "../ui/Button";
import { SectorMap } from "./SectorMap";
import { ORIGIN_COLOR, ORIGIN_LABEL, STOPS, formatValue } from "./stops";

type Props = { onBack: () => void; onPlay: () => void };

function Datum({ record }: { record: TelemetryRecord }) {
  const value = formatValue(record);
  const long = typeof record.valor === "string";
  return (
    <li className="flex flex-col gap-1 border-t border-line py-3 first:border-t-0 first:pt-0">
      <span className="text-[12px] text-muted">{record.nombre}</span>
      {value === null ? (
        <span className="text-[14px] text-faint">
          Sin dato{record.notaCobertura ? <span className="block text-[12px] leading-snug">{record.notaCobertura}</span> : null}
        </span>
      ) : (
        <span className={long ? "text-[14px] leading-snug text-ink" : "font-display text-[22px] font-semibold leading-tight text-ink"}>{value}</span>
      )}
      <span className="text-[11px] text-faint">
        <b className={`font-semibold ${ORIGIN_COLOR[record.clasificacion]}`}>{ORIGIN_LABEL[record.clasificacion]}</b> · {record.instrumento}
      </span>
    </li>
  );
}

/**
 * Explorador del sector boxwork: un mapa con las 4 paradas del dataset, la foto
 * real de cada una y sus datos marcados como medidos, derivados o simulados.
 */
export function Explorer({ onBack, onPlay }: Props) {
  const [index, setIndex] = useState(2); // arranca en las crestas boxwork
  const stop = STOPS[index]!;

  const select = useCallback((id: string) => {
    const i = STOPS.findIndex((s) => s.id === id);
    if (i >= 0) setIndex(i);
  }, []);
  const step = useCallback((d: number) => setIndex((i) => Math.min(STOPS.length - 1, Math.max(0, i + d))), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  return (
    <div className="absolute inset-0 overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-[1320px] flex-col gap-6 px-5 pb-10 pt-6 sm:px-10 sm:pt-9">
        <header className="flex flex-wrap items-center gap-4">
          <Button onClick={onBack} aria-label="Volver al cráter Gale">
            ← Cráter Gale
          </Button>
          <div className="mr-auto">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#9FCBC4]">Explorar</p>
            <h1 className="font-display text-[22px] font-semibold">Sector boxwork · Mount Sharp</h1>
          </div>
          <p className="flex gap-3 text-[12px] text-muted">
            <span><b className={ORIGIN_COLOR.medido}>Medido</b> por Curiosity</span>
            <span><b className={ORIGIN_COLOR.derivado}>Derivado</b> de mapas</span>
            <span><b className={ORIGIN_COLOR.simulado}>Simulado</b></span>
          </p>
        </header>

        <div className="grid flex-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-4">
            <SectorMap stops={STOPS} selectedId={stop.id} onSelect={select} />
            <ol className="flex flex-col gap-1.5">
              {STOPS.map((s, i) => {
                const active = i === index;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-current={active ? "step" : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${active ? "bg-[#1A1B2C]" : "hover:bg-white/[0.04]"}`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[12px] font-semibold ${active ? "bg-ink text-void" : "border border-line-strong text-muted"}`}>
                        {s.number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium text-ink">{s.title}</span>
                        <span className="block text-[12px] text-muted">
                          {s.kind} · {s.sol}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-auto rounded-2xl border border-line p-4">
              <p className="text-[13px] leading-relaxed text-soft">¿Y si caminaras vos por acá? Probalo en una salida.</p>
              <Button tone="lilac" className="mt-3 w-full" onClick={onPlay}>
                Jugar una salida →
              </Button>
            </div>
          </aside>

          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={stop.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.3 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="flex min-w-0 flex-col gap-5"
            >
              <figure className="relative aspect-[16/8] w-full overflow-hidden rounded-2xl border border-line bg-[#0E0F1C]">
                <Image
                  src={stop.photo.src}
                  alt={stop.photo.alt}
                  fill
                  sizes="(min-width: 1024px) 900px, 100vw"
                  className={stop.photo.width < 600 ? "object-contain" : "object-cover"}
                  priority
                />
                <figcaption className="absolute bottom-3 left-3 rounded-lg bg-void/85 px-2.5 py-1.5 text-[12px] text-soft">
                  Foto real · {stop.photo.credit}
                </figcaption>
              </figure>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-[640px]">
                  <p className={`text-[12px] uppercase tracking-[0.14em] ${stop.excluded ? "text-[#E3A9B6]" : "text-muted"}`}>
                    Parada {stop.number} · {stop.kind}
                  </p>
                  <h2 className="mt-1 font-display text-[clamp(26px,2.6vw,36px)] font-bold leading-tight">{stop.title}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-soft">{stop.description}</p>
                </div>
                <dl className="flex gap-6 text-right">
                  <div>
                    <dt className="text-[12px] text-muted">Elevación</dt>
                    <dd className="font-display text-[18px] font-semibold">{stop.elevation.toLocaleString("es-AR")} m</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-muted">Pendiente</dt>
                    <dd className={`font-display text-[18px] font-semibold ${stop.slope > 22 ? "text-[#E3A9B6]" : ""}`}>{stop.slope.toLocaleString("es-AR")}°</dd>
                  </div>
                </dl>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {stop.groups.map((g) => (
                  <section key={g.title} className="rounded-2xl border border-line bg-[#0E0F1C]/70 p-4">
                    <h3 className="mb-3 text-[12px] uppercase tracking-[0.14em] text-muted">{g.title}</h3>
                    <ul>
                      {g.records.map((r) => (
                        <Datum key={r.id} record={r} />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              <nav className="flex justify-between" aria-label="Paradas">
                <Button onClick={() => step(-1)} disabled={index === 0}>
                  ← Anterior
                </Button>
                <Button onClick={() => step(1)} disabled={index === STOPS.length - 1}>
                  Siguiente →
                </Button>
              </nav>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
