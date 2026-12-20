"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type MarsPhoto, PHOTOS, RARITY_ORDER, type Rarity } from "~/data/photos";
import { RARITY } from "./Sheets";
import type { Profile } from "./useProfile";

const NAMES: Record<Rarity, { one: string; many: string; where: string }> = {
  legendaria: { one: "Legendaria", many: "Legendarias", where: "cresta grande" },
  epica: { one: "Épica", many: "Épicas", where: "cresta grande" },
  rara: { one: "Rara", many: "Raras", where: "niebla" },
  comun: { one: "Común", many: "Comunes", where: "crestas" },
};

/** Columnas por rareza: las difíciles más grandes. */
const COLS: Record<Rarity, string> = {
  legendaria: "grid-cols-2",
  epica: "grid-cols-2 md:grid-cols-4",
  rara: "grid-cols-2 md:grid-cols-3 lg:grid-cols-6",
  comun: "grid-cols-3 md:grid-cols-4 lg:grid-cols-8",
};

type Filter = Rarity | "all";
type Props = { profile: Profile; onSeen: (id: string) => void; onClose: () => void };

/** Álbum a pantalla completa: las fotos por rareza, los huecos de las que faltan y la vista grande. */
export function Album({ profile, onSeen, onClose }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const owned = useMemo(() => new Set(profile.album), [profile.album]);
  const list = useMemo(() => RARITY_ORDER.flatMap((r) => PHOTOS.filter((p) => p.rarity === r && owned.has(p.id))), [owned]);
  const count = (r: Rarity) => [PHOTOS.filter((p) => p.rarity === r && owned.has(p.id)).length, PHOTOS.filter((p) => p.rarity === r).length] as const;
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => closeBtn.current?.focus(), []);
  useEffect(() => {
    if (open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const show = useCallback(
    (id: string) => {
      setOpen(id);
      if (profile.fresh.includes(id)) onSeen(id);
    },
    [profile.fresh, onSeen],
  );

  return (
    <div className="absolute inset-0 z-30 overflow-y-auto bg-void" role="dialog" aria-modal="true" aria-label="Álbum">
      <div className="mx-auto max-w-[1180px] px-6 pb-20 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#232638] pb-5">
          <div>
            <h2 className="font-display text-[44px] font-bold leading-[1.05]">Álbum</h2>
            <p className="mt-2 text-soft">Fotos reales de Curiosity en el sector boxwork y Mount Sharp.</p>
          </div>
          <div className="flex items-end gap-6">
            <p className="text-right font-display text-[44px] font-semibold leading-none">
              {profile.album.length}
              <span className="text-muted">/{PHOTOS.length}</span>
              <small className="mt-1.5 block font-sans text-[13px] font-normal text-muted">
                {profile.runs} {profile.runs === 1 ? "salida" : "salidas"}
              </small>
            </p>
            <button ref={closeBtn} type="button" onClick={onClose} className="h-11 rounded-lg px-4 text-soft hover:bg-[#151829] hover:text-ink">
              Volver al juego
            </button>
          </div>
        </div>

        <div className="mb-2 mt-4 flex flex-wrap gap-x-6 gap-y-1" role="group" aria-label="Filtrar por rareza">
          {(["all", ...RARITY_ORDER] as Filter[]).map((f) => {
            const on = filter === f;
            const color = f === "all" ? "#ECEAF4" : RARITY[f].color;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f)}
                className={`min-h-10 border-b-2 ${on ? "text-ink" : "border-transparent text-muted hover:text-soft"}`}
                style={on ? { borderColor: color } : undefined}
              >
                {f === "all" ? "Todas" : NAMES[f].many}
                {f !== "all" && (
                  <span className="ml-1.5 text-[13px] text-muted">
                    {count(f)[0]}/{count(f)[1]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {RARITY_ORDER.filter((r) => filter === "all" || filter === r).map((r) => {
          const [have, all] = count(r);
          return (
            <section key={r} className="mt-9">
              <h3 className="mb-3.5 flex items-baseline gap-2.5 font-display text-[15px] font-semibold" style={{ color: RARITY[r].color }}>
                {NAMES[r].many}
                <span className="font-sans text-[13px] font-normal text-muted">
                  {have} de {all} · salen en {NAMES[r].where}
                </span>
              </h3>
              <div className={`grid gap-x-4 gap-y-5 ${COLS[r]}`}>
                {PHOTOS.filter((p) => p.rarity === r).map((p) =>
                  owned.has(p.id) ? (
                    <Tile key={p.id} photo={p} times={profile.found[p.id]?.n ?? 1} fresh={profile.fresh.includes(p.id)} big={r === "legendaria" || r === "epica"} onOpen={show} />
                  ) : (
                    <div key={p.id}>
                      <div className="grid aspect-[4/3] place-items-center rounded-[4px] bg-[#11131F] text-[12.5px] text-muted">Sale en {NAMES[r].where}</div>
                      <span className="mt-2 block text-sm text-muted">Sin descubrir</span>
                    </div>
                  ),
                )}
              </div>
            </section>
          );
        })}
      </div>

      {open && <Viewer list={list} id={open} profile={profile} onMove={show} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Tile({ photo, times, fresh, big, onOpen }: { photo: MarsPhoto; times: number; fresh: boolean; big: boolean; onOpen: (id: string) => void }) {
  const color = RARITY[photo.rarity].color;
  return (
    <button type="button" onClick={() => onOpen(photo.id)} className="group block w-full text-left">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-[#11131F]">
        <Image src={photo.card} alt="" fill sizes={big ? "(min-width: 768px) 560px, 50vw" : "(min-width: 1024px) 150px, 33vw"} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px]" style={{ background: color }} />
      </div>
      <span className="mt-2 block truncate text-sm text-ink">{photo.title}</span>
      <span className="flex gap-2 text-[12.5px] text-muted">
        <b className="font-medium" style={{ color }}>
          {NAMES[photo.rarity].one}
        </b>
        {times > 1 && <span>×{times}</span>}
        {fresh && <span className="text-[#9FCBC4]">nueva</span>}
      </span>
    </button>
  );
}

function Viewer({ list, id, profile, onMove, onClose }: { list: MarsPhoto[]; id: string; profile: Profile; onMove: (id: string) => void; onClose: () => void }) {
  const i = Math.max(0, list.findIndex((p) => p.id === id));
  const photo = list[i]!;
  const found = profile.found[photo.id];
  const step = useCallback((d: number) => onMove(list[(i + d + list.length) % list.length]!.id), [i, list, onMove]);
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => next.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, onClose]);

  const nav = "grid h-11 min-w-11 place-items-center rounded-md text-lg text-soft hover:bg-[#171A29] hover:text-ink";
  return (
    <div className="fixed inset-0 z-40 grid grid-rows-[1fr_auto] bg-[rgba(6,7,13,.97)]" role="dialog" aria-modal="true" aria-label={photo.title}>
      <div className="relative m-4 mb-0 min-h-0 md:m-7 md:mb-0" onClick={onClose}>
        <Image key={photo.id} src={photo.src} alt={photo.title} fill sizes="100vw" className="object-contain" />
      </div>
      <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-end justify-between gap-4 px-4 pb-6 pt-5 md:px-7">
        <div>
          <h3 className="font-display text-[22px] font-semibold leading-tight">{photo.title}</h3>
          <p className="mt-1 text-[13.5px] text-muted">
            <b className="font-medium" style={{ color: RARITY[photo.rarity].color }}>
              {NAMES[photo.rarity].one}
            </b>{" "}
            · {photo.credit}
            {found && ` · encontrada ${found.n} ${found.n > 1 ? "veces" : "vez"}, la primera en la salida ${found.run}`}
          </p>
        </div>
        <nav className="flex items-center gap-1 text-[13px] text-muted">
          <button type="button" onClick={() => step(-1)} className={nav} aria-label="Anterior">
            ←
          </button>
          <span>
            {i + 1} / {list.length}
          </span>
          <button ref={next} type="button" onClick={() => step(1)} className={nav} aria-label="Siguiente">
            →
          </button>
          <button type="button" onClick={onClose} className={nav} aria-label="Cerrar">
            ✕
          </button>
        </nav>
      </div>
    </div>
  );
}
