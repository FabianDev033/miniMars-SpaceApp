import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import { type RunState, summarize } from "~/domain/game/engine";
import { MEDALS, MISSION_BONUS, TANK, TIERS } from "~/domain/game/rules";
import { type MarsPhoto, PHOTOS, PHOTO_BY_ID, type Rarity } from "~/data/photos";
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

function PhotoTile({ photo }: { photo: MarsPhoto }) {
  return (
    <figure className="m-0 overflow-hidden rounded-[10px] border-[1.5px] bg-[#0F1220]" style={{ borderColor: RARITY[photo.rarity].color }}>
      <div className="relative aspect-[4/3]">
        <Image src={photo.src} alt={photo.title} fill sizes="140px" className="object-cover" />
      </div>
      <figcaption className="truncate px-1.5 py-1 text-left text-[11px] text-soft" title={photo.credit}>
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
              <Image src={photo.src} alt={photo.title} fill sizes="260px" className="object-cover" />
            </div>
            <div className="px-3.5 py-2.5 text-left">
              <b className="block font-display text-[15px] font-semibold">{photo.title}</b>
              <span className="font-mono text-[11px] tracking-[0.12em]" style={{ color: r.color }}>
                {r.name} · NASA/JPL-CALTECH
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
  ["bubble", "#9FCBC4", `Tenés ${TANK} burbujas de oxígeno. Caminar a una baliza gasta 1, y volver gasta 1 por cada paso que diste.`],
  ["star", "#E3C99C", "En cada parada tirás el dado y juntás estrellas. Cada cara tiene su calidad, de común a legendaria, y en rojo las malas."],
  ["boom", "#EE7681", "Podés arriesgar otra tirada. Si sale polvo, perdés lo de esa parada. Si guardás, va a la mochila y no se pierde."],
  ["mystery", "#C4BFE6", "La Niebla tiene un dado tapado: no sabés qué caras tiene hasta que salen. Puede tener ×2… o mucho polvo."],
  ["objetivo", "#E3C99C", "Llegá a la cresta grande y volvé a la base antes de quedarte sin aire."],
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

export function AlbumSheet({ owned, onClose }: { owned: string[]; onClose: () => void }) {
  return (
    <Sheet label="Álbum">
      <h2 className="font-display text-[26px] font-bold">Álbum</h2>
      <p className="text-soft">
        {owned.length} de {PHOTOS.length} fotos reales de Curiosity
      </p>
      <div className="grid w-full grid-cols-3 gap-2">
        {PHOTOS.map((p) => (owned.includes(p.id) ? <PhotoTile key={p.id} photo={p} /> : <div key={p.id} className="aspect-[4/3] rounded-[10px] border-[1.5px] border-dashed border-[#343852]" />))}
      </div>
      <button type="button" autoFocus onClick={onClose} className={plain}>
        Cerrar
      </button>
    </Sheet>
  );
}

const END = {
  mision: { title: "¡Misión cumplida!", text: `Llegaste a la cresta grande y volviste. +${MISSION_BONUS} estrellas de premio.`, rover: "Linda salida. ¿Otra?" },
  volviste: { title: "Volviste a la base", text: "", rover: "Linda salida. ¿Otra?" },
  rescatado: { title: "Te tuvieron que rescatar", text: "Se acabó el aire. Las estrellas se pierden, pero las fotos te las quedás.", rover: "Perdón por el remolque. La próxima guardamos antes." },
};

/** Cierre de la salida: estrellas, medallas y las fotos que trajiste. */
export function RunResult({ run, record, onAgain, onExit }: { run: RunState; record: number; onAgain: () => void; onExit: () => void }) {
  const s = summarize(run);
  const copy = END[s.kind];
  const text = copy.text || (run.bag ? "Sano, salvo y con la mochila cargada." : "Sano y salvo. La mochila vino vacía, pero la próxima sale.");
  const photos = run.photos.map((id) => PHOTO_BY_ID[id]).filter((p) => p !== undefined);
  return (
    <Sheet label={copy.title}>
      <h2 className="font-display text-[26px] font-bold">{copy.title}</h2>
      <p className="text-soft">{text}</p>
      <p className="flex items-center gap-2.5 font-display text-[44px] font-bold text-[#E3C99C]">
        {s.stars} <Icon name="star" size={40} />
      </p>
      <div className="flex gap-2" aria-label={`${s.medals} de ${MEDALS.length} medallas`}>
        {MEDALS.map((m) => (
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
      <div className="flex w-full gap-2.5">
        <button type="button" autoFocus onClick={onAgain} className={safe}>
          Otra salida
        </button>
        <button type="button" onClick={onExit} className={plain}>
          Volver al inicio
        </button>
      </div>
      <p className="text-xs text-muted">{s.stars > 0 && s.stars >= record ? "¡Nuevo récord!" : `Récord: ${record} estrellas`}</p>
    </Sheet>
  );
}
