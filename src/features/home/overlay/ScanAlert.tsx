"use client";

import { AnimatePresence, motion } from "framer-motion";

export type AlertKind = "explore" | "play";

const COPY: Record<AlertKind, { title: string; detail: string; dot: string; ring: string }> = {
  explore: {
    title: "Señal fijada en Gale",
    detail: "Escaneando el cráter · 5,4° S 137,8° E",
    dot: "bg-sage",
    ring: "border-sage/50",
  },
  play: {
    title: "Alerta de expedición",
    detail: "Preparando la salida al sector boxwork",
    dot: "bg-lilac",
    ring: "border-lilac/50",
  },
};

/** Aviso corto que acompaña al pulso del escáner al cambiar de camino. */
export function ScanAlert({ kind }: { kind: AlertKind | null }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 top-6 z-20 flex justify-center px-6">
      <AnimatePresence>
        {kind && (
          <motion.div
            key={kind}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.3 } }}
            className={`flex items-center gap-3.5 rounded-2xl border bg-void/85 px-5 py-3.5 ${COPY[kind].ring}`}
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className={`absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:animate-none ${COPY[kind].dot}`} />
              <span className={`relative h-2.5 w-2.5 rounded-full ${COPY[kind].dot}`} />
            </span>
            <span className="flex flex-col">
              <span className="font-display text-[15px] font-semibold text-ink">{COPY[kind].title}</span>
              <span className="text-[13px] text-muted">{COPY[kind].detail}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
