import { motion } from "framer-motion";

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function Die({ value, delay }: { value: number; delay: number }) {
  return (
    <motion.div
      initial={{ rotate: -120, scale: 0.6, opacity: 0 }}
      animate={{ rotate: 0, scale: 1, opacity: 1 }}
      transition={{ delay, type: "spring", stiffness: 260, damping: 18 }}
      className="grid h-14 w-14 grid-cols-3 gap-1 rounded-[14px] bg-ink p-2.5"
      role="img"
      aria-label={`Dado: ${value}`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="flex items-center justify-center">
          {PIPS[value]?.includes(i) && <span className="h-2 w-2 rounded-full bg-void" />}
        </span>
      ))}
    </motion.div>
  );
}

/** Dos dados con su total. La animación se repite en cada tirada nueva (cambia la `key`). */
export function Dice({ dice, bonus, total }: { dice: [number, number]; bonus: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <Die value={dice[0]} delay={0} />
      <Die value={dice[1]} delay={0.08} />
      {bonus !== 0 && (
        <span className="font-mono text-[16px] text-muted">
          {bonus > 0 ? "+" : "−"}
          {Math.abs(bonus)}
        </span>
      )}
      <motion.span
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.35 }}
        className="font-display text-[32px] font-bold"
      >
        = {total}
      </motion.span>
    </div>
  );
}
