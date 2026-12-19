import { motion } from "framer-motion";
import Image from "next/image";
import { type RunState, summarize } from "~/domain/game/engine";
import { PHOTO_BY_ID } from "~/data/photos";
import { Button } from "../ui/Button";

type Props = { run: RunState; onAgain: () => void; onExit: () => void };

const COPY = {
  cumplida: { eyebrow: "Misión cumplida", title: "Volviste con los nódulos", tone: "text-sage", rover: "Lo logramos. Te dejo festejar, yo no puedo." },
  volviste: { eyebrow: "De vuelta en la base", title: "Volviste con reserva", tone: "text-sage", rover: "Sin los nódulos, pero enteros. La próxima." },
  justo: { eyebrow: "Llegaste justo", title: "Volviste por debajo de la reserva", tone: "text-[#E3BFA0]", rover: "Técnicamente vivo. Muy técnicamente." },
  rescatado: { eyebrow: "Te rescataron", title: "Te quedaste sin oxígeno", tone: "text-[#E3A9B6]", rover: "Las muestras se quedaron allá. Vos no, por suerte." },
} as const;

/** Cierre de la salida: cómo volviste, qué trajiste y las fotos nuevas. */
export function RunResult({ run, onAgain, onExit }: Props) {
  const s = summarize(run);
  const copy = COPY[s.kind];
  const photos = run.photos.map((id) => PHOTO_BY_ID[id]).filter((p) => p !== undefined);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-void/85 p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-result-title"
    >
      <motion.section
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1, transition: { delay: 0.1, duration: 0.4 } }}
        className="flex w-full max-w-[560px] flex-col gap-5 rounded-[24px] border border-line bg-[#0E0F1C] p-7"
      >
        <div>
          <p className={`text-[12px] uppercase tracking-[0.16em] ${copy.tone}`}>{copy.eyebrow}</p>
          <h2 id="run-result-title" className="mt-1 font-display text-[30px] font-bold leading-tight">
            {copy.title}
          </h2>
        </div>
        <dl className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-void/60 p-3.5">
            <dt className="text-[12px] text-muted">O₂ al llegar</dt>
            <dd className="font-display text-[24px] font-semibold">{s.o2} min</dd>
          </div>
          <div className="rounded-xl bg-void/60 p-3.5">
            <dt className="text-[12px] text-muted">Muestras</dt>
            <dd className="font-display text-[24px] font-semibold">{run.samples}</dd>
          </div>
          <div className="rounded-xl bg-void/60 p-3.5">
            <dt className="text-[12px] text-muted">Lugares</dt>
            <dd className="font-display text-[24px] font-semibold">{new Set(run.path).size - 1}</dd>
          </div>
        </dl>
        {photos.length > 0 && (
          <div>
            <p className="mb-2 text-[12px] text-muted">Fotos reales de Curiosity que conseguiste</p>
            <ul className="grid grid-cols-3 gap-2.5">
              {photos.map((p) => (
                <li key={p.id} className="overflow-hidden rounded-xl border border-line">
                  <div className="relative aspect-[4/3]">
                    <Image src={p.src} alt={p.title} fill sizes="180px" className="object-cover" />
                  </div>
                  <p className="truncate px-2 py-1.5 text-[11px] text-soft" title={p.credit}>
                    {p.title}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-[13px] text-soft">
          <span className="mr-1.5 text-faint">Rover:</span>“{copy.rover}”
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button tone="lilac" autoFocus onClick={onAgain}>
            Otra salida
          </Button>
          <Button onClick={onExit}>Volver al inicio</Button>
        </div>
      </motion.section>
    </motion.div>
  );
}
