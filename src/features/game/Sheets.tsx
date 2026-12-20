import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import { type RunState, summarize, tankOf } from "~/domain/game/engine";
import { type Settled, TRIPS } from "~/domain/game/progress";
import { MEDALS, TIERS } from "~/domain/game/rules";
import { type MarsPhoto, PHOTO_BY_ID, type Rarity } from "~/data/photos";
import { Icon, type IconName } from "./icons";

export const RARITY: Record<Rarity, { name: string; color: string }> = {
  comun: { name: "COMÚN", color: TIERS.comun.color },
  rara: { name: "RARA", color: TIERS.raro.color },
  epica: { name: "ÉPICA", color: TIERS.epico.color },
  legendaria: { name: "LEGENDARIA", color: TIERS.legendario.color },
};

function Sheet({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-[rgba(6,7,13,.72)] p-4" role="dialog" aria-modal="true" aria-label={label}>
      <div className="flex w-full max-w-[460px] flex-col items-center gap-3.5 rounded-[22px] border border-[#343852] bg-[#0E1120] p-6 text-center">{children}</div>
    </div>
  );
}

const btn = "min-h-12 w-full rounded-xl border font-semibold";
const safe = `${btn} border-[#9FCBC4] bg-[#12292A] text-[#DDF0EC] hover:bg-[#173335]`;
const plain = `${btn} border-lilac bg-[#171629] hover:bg-[#1F1D36]`;

export function PhotoTile({ photo }: { photo: MarsPhoto }) {
  return (
    <figure className="m-0 text-left">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-[#11131F]" style={{ boxShadow: `inset 0 -2px 0 ${RARITY[photo.rarity].color}` }}>
        <Image src={photo.card} alt={photo.title} fill sizes="160px" className="-z-0 object-cover" />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px]" style={{ background: RARITY[photo.rarity].color }} />
      </div>
      <figcaption className="mt-1.5 truncate text-[12px] text-soft" title={photo.credit}>
        {photo.title}
      </figcaption>
    </figure>
  );
}

/** La foto ganada cae boca abajo y se da vuelta. */
export function PhotoCard({ id, isNew, onClose }: { id: string; isNew: boolean; onClose: () => void }) {
  const photo = PHOTO_BY_ID[id];
  const [flip, setFlip] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setFlip(true), 350);
    return () => window.clearTimeout(t);
  }, [id]);
  if (!photo) return null;
  const r = RARITY[photo.rarity];
  return (
    <Sheet label="Foto nueva">
      <p className="font-display text-sm font-semibold text-[#9FCBC4]">{isNew ? "¡Foto nueva para el álbum!" : "Repetida, pero linda igual"}</p>
      <div className={`pc ${flip ? "flip" : ""}`} style={{ "--rc": r.color } as React.CSSProperties}>
        <div className="in">
          <div className="side front">
            <div className="relative h-60 w-full">
              <Image src={photo.card} alt={photo.title} fill sizes="320px" className="object-cover" />
            </div>
            <div className="px-3.5 py-2.5 text-left">
              <b className="block font-display text-[15px] font-semibold">{photo.title}</b>
              <span className="font-mono text-[11px] tracking-[0.12em]" style={{ color: r.color }}>
                {r.name} · {photo.credit}
              </span>
            </div>
          </div>
          <div className="side back">
            <Icon name="photo" size={64} />
          </div>
        </div>
      </div>
      <button type="button" autoFocus onClick={onClose} className={`${safe} max-w-[200px]`}>
        ¡Genial!
      </button>
    </Sheet>
  );
}

const RULES: [IconName, string, string][] = [
  ["bubble", "#9FCBC4", "Tenés 10 burbujas de oxígeno (más con el tanque grande). Caminar a una baliza gasta 1, y volver gasta 1 por cada paso que diste."],
  ["star", "#E3C99C", "En cada parada tirás el dado y juntás estrellas. Cada cara tiene su calidad, de común a legendaria, y en rojo las malas."],
  ["boom", "#EE7681", "Podés arriesgar otra tirada. Si sale polvo, perdés lo de esa parada. Si guardás, va a la mochila y no se pierde."],
  ["mystery", "#C4BFE6", "La Niebla tiene un dado tapado: no sabés qué caras tiene hasta que salen. Puede tener ×2… o mucho polvo."],
  ["objetivo", "#E3C99C", "Llegá a la cresta grande y volvé a la base. Así cobrás el premio y se abre la próxima salida."],
  ["shield", "#9FCBC4", "Lo que traés a la base son créditos para mejorar el traje y el rover en el hangar. Si te rescatan, perdés lo de esa salida."],
];

export function HelpSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet label="Cómo se juega">
      <h2 className="font-display text-[26px] font-bold">Cómo se juega</h2>
      <ul className="flex w-full flex-col gap-2.5 text-left">
        {RULES.map(([icon, color, text]) => (
          <li key={icon} className="flex items-center gap-3">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-[10px] border border-[#343852] bg-[#0F1220]" style={{ color }}>
              <Icon name={icon} size={20} />
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-center gap-1.5">
        {Object.values(TIERS).map((t) => (
          <span key={t.name} className="chip !h-auto !w-auto rounded-full px-2.5 py-1 font-display text-xs font-semibold" style={{ "--tc": t.color } as React.CSSProperties}>
            {t.name}
          </span>
        ))}
      </div>
      <button type="button" autoFocus onClick={onClose} className={safe}>
        ¡Vamos!
      </button>
    </Sheet>
  );
}

const END = {
  mision: { title: "¡Misión cumplida!", text: "", rover: "Linda salida. ¿Otra?" },
  volviste: { title: "Volviste a la base", text: "", rover: "Linda salida. ¿Otra?" },
  rescatado: { title: "Te tuvieron que rescatar", text: "Se acabó el aire. Las estrellas se pierden, pero las fotos te las quedás.", rover: "Perdón por el remolque. La próxima guardamos antes." },
};

/** Cierre de la salida: estrellas, medallas y las fotos que trajiste. */
export function RunResult({ run, settled, onAgain, onHangar }: { run: RunState; settled: Settled | null; onAgain: () => void; onHangar: () => void }) {
  const s = summarize(run);
  const trip = TRIPS[run.trip]!;
  const copy = END[s.kind];
  const title = s.kind === "mision" && trip.boss ? "¡Le ganaste a la tormenta!" : copy.title;
  const text =
    s.kind === "mision"
      ? `${trip.boss ? "Venciste a la tormenta de la cima" : "Llegaste a la cresta grande"} y volviste. +${trip.bonus} de premio.`
      : copy.text || (run.bag ? "Sano, salvo y con la mochila cargada." : "Sano y salvo. La mochila vino vacía, pero la próxima sale.");
  const medals = MEDALS.map((m) => m + 3 * run.trip);
  const photos = run.photos.map((id) => PHOTO_BY_ID[id]).filter((p) => p !== undefined);
  return (
    <Sheet label={title}>
      <p className="font-mono text-[11px] tracking-[0.14em] text-muted">
        SALIDA {run.trip + 1} · {trip.name.toUpperCase()}
      </p>
      <h2 className="-mt-2 font-display text-[26px] font-bold">{title}</h2>
      <p className="text-soft">{text}</p>
      <p className="flex items-center gap-2.5 font-display text-[44px] font-bold text-[#E3C99C]">
        {s.stars} <Icon name="star" size={40} />
      </p>
      <div className="flex gap-2" aria-label={`${medals.filter((m) => s.stars >= m).length} de ${MEDALS.length} medallas`}>
        {medals.map((m) => (
          <span key={m} className={s.stars >= m ? "text-[#E3C99C]" : "text-[#343852]"}>
            <Icon name="star" size={34} filled={s.stars >= m} />
          </span>
        ))}
      </div>
      {photos.length > 0 ? (
        <div className="grid w-full grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <PhotoTile key={`${p.id}-${i}`} photo={p} />
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-soft">Esta vez no hubo fotos.</p>
      )}
      <p className="text-[13px] text-soft">
        <span className="mr-1.5 text-faint">Rover:</span>“{copy.rover}”
      </p>
      {settled && (
        <p className="text-[14px] text-soft">
          {s.kind === "rescatado" ? (settled.lost ? `Perdiste ${settled.lost} estrellas de esta salida.` : "No sumaste créditos esta vez.") : `+${settled.gained} créditos de misión.`} Total:{" "}
          <b className="text-[#E3C99C]">{settled.progress.credits}</b>
          {settled.unlocked !== null ? (
            <span className="mt-1 block font-semibold text-ink">
              Abriste la salida {settled.unlocked + 1}: {TRIPS[settled.unlocked]!.name}
            </span>
          ) : s.kind === "volviste" ? (
            <span className="mt-1 block">Llegá a la cima para abrir la próxima salida.</span>
          ) : null}
        </p>
      )}
      <div className="flex w-full gap-2.5">
        <button type="button" onClick={onAgain} className={plain}>
          Repetir salida
        </button>
        <button type="button" autoFocus onClick={onHangar} className={safe}>
          Volver al hangar
        </button>
      </div>
      {settled && (
        <p className="text-xs text-muted">{s.kind === "mision" && s.stars > settled.prevBest ? "¡Nuevo récord en esta salida!" : `Récord de esta salida: ${settled.prevBest}`}</p>
      )}
    </Sheet>
  );
}

const WHERE = { base: "la base", cresta: "la cresta", ciencia: "la zona de ciencia", niebla: "la niebla", refugio: "el refugio", objetivo: "la cresta grande", jefe: "la tormenta" } as const;

/** Al volver a Jugar con una salida a medias: seguirla o empezar otra. */
export function ResumeSheet({ run, onResume, onFresh }: { run: RunState; onResume: () => void; onFresh: () => void }) {
  const where = WHERE[run.map.nodes[run.at]!.kind];
  const photos = run.photos.map((id) => PHOTO_BY_ID[id]).filter((p) => p !== undefined);
  const stat = "rounded-xl border border-[#343852] bg-[#0C0E1A] px-1.5 py-2.5";
  return (
    <Sheet label="Salida guardada">
      <h2 className="font-display text-[24px] font-bold">Tenés una salida a medias</h2>
      <p className="text-[14px] text-soft">
        <span className="mr-1.5 text-faint">Rover:</span>“Te quedé esperando en {where}. Ni me moví, lo juro. ¿Seguimos?”
      </p>
      <div className="grid w-full grid-cols-3 gap-2">
        <div className={stat} aria-label={`${run.o2} de ${tankOf(run)} burbujas`}>
          <div className="mx-auto grid w-fit grid-cols-5 gap-1 py-1">
            {Array.from({ length: tankOf(run) }, (_, i) => (
              <span key={i} className={`bb ${i < run.o2 ? "full" : "empty"} !h-3 !w-3`} />
            ))}
          </div>
          <small className="text-xs text-muted">{run.o2} burbujas</small>
        </div>
        <div className={stat}>
          <b className="flex items-center justify-center gap-1 font-display text-xl text-[#E3C99C]">
            <Icon name="star" size={18} /> {run.bag + run.pot}
          </b>
          <small className="text-xs text-muted">{run.pot ? `${run.pot} en juego` : "en la mochila"}</small>
        </div>
        <div className={stat}>
          <b className="block font-display text-xl">
            {run.path.length - 1} / {TRIPS[run.trip]!.layers + 1}
          </b>
          <small className="text-xs text-muted">balizas</small>
        </div>
      </div>
      {photos.length > 0 && (
        <div className="grid w-full grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <PhotoTile key={`${p.id}-${i}`} photo={p} />
          ))}
        </div>
      )}
      <button type="button" autoFocus onClick={onResume} className={safe}>
        Seguir la salida
      </button>
      <button type="button" onClick={onFresh} className={plain}>
        Empezar otra
      </button>
      <p className="text-xs text-muted">Si empezás otra, las estrellas de esta se pierden. Las fotos ya están en el álbum.</p>
    </Sheet>
  );
}
