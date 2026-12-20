import { motion } from "framer-motion";

export const TUTORIAL = [
  "Soy tu rover. Esto es el sector boxwork visto desde tu casco. Las balizas violetas son los lugares a los que podés ir.",
  "Cada baliza dice cuánto oxígeno cuesta llegar. Al llegar pasa algo: elegís qué hacer y, a veces, tirás los dados.",
  "La barra de la izquierda es tu O₂. La línea rosa es la reserva: volvé antes de cruzarla o te tengo que rescatar.",
];

type Props = {
  /** Paso del tutorial (0 a 2) o null si ya terminó. */
  step: number | null;
  hint: string;
  onNext: () => void;
  onSkip: () => void;
};

/** El rover habla abajo a la izquierda: primero el tutorial, después consejos según la situación. */
export function RoverBubble({ step, hint, onNext, onSkip }: Props) {
  const tutorial = step !== null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute bottom-16 left-16 flex w-[420px] max-w-[calc(100%-128px)] items-start gap-3.5"
    >
      <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full border border-[#9FCBC4] bg-[#0F1A1E]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9FCBC4" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="5" y="8" width="14" height="8" rx="2" />
          <circle cx="9.5" cy="12" r="1.2" />
          <circle cx="14.5" cy="12" r="1.2" />
          <path d="M12 8V5M10 4h4M7 19a1.5 1.5 0 1 0 0 .01M17 19a1.5 1.5 0 1 0 0 .01" />
        </svg>
      </span>
      <div className="flex flex-1 flex-col gap-2 rounded-[4px_16px_16px_16px] border border-[#2A3146] bg-[#0B0E17]/95 px-[18px] py-4" aria-live="polite">
        <span className="font-mono text-[11px] tracking-[0.12em] text-[#9FCBC4]">
          ROVER{tutorial ? ` · TUTORIAL ${step + 1}/${TUTORIAL.length}` : ""}
        </span>
        <span className="text-[15px] leading-normal text-ink">{tutorial ? TUTORIAL[step] : hint}</span>
        {tutorial && (
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onSkip} className="h-11 px-3 text-sm text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
              Ya sé
            </button>
            <button
              type="button"
              autoFocus
              onClick={onNext}
              className="h-11 rounded border border-[#9FCBC4] bg-[#0F1A1E] px-4 text-sm text-ink hover:bg-[#13242A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
            >
              {step < TUTORIAL.length - 1 ? "Siguiente" : "Dale"}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
