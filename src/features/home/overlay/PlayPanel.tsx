type Props = { onBack: () => void };

export function PlayPanel({ onBack }: Props) {
  return (
    <div className="absolute inset-x-0 top-[19vh] flex flex-col items-center gap-4 px-6 text-center">
      <p className="text-xs uppercase tracking-[0.16em] text-[#C4BFE6]">Modo juego</p>
      <h2 className="font-display text-[clamp(56px,6.1vw,88px)] font-bold leading-none tracking-[-0.02em]">Salida 1</h2>
      <p className="text-[17px] text-soft">Sector boxwork · Mount Sharp</p>
      <div className="mt-4 h-1.5 w-[260px] overflow-hidden rounded-full bg-[#23263A]" role="progressbar" aria-label="Preparando el hábitat" aria-valuenow={62} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full w-[62%] bg-lilac" />
      </div>
      <p className="text-[13px] text-muted">Preparando el hábitat…</p>
      <div className="pointer-events-auto mt-4 flex gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="h-12 rounded-xl border border-line-strong bg-void px-[18px] text-[15px] font-medium transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
        >
          Volver
        </button>
        <button
          type="button"
          disabled
          title="Próximamente"
          className="h-12 rounded-xl bg-lilac px-5 font-display text-[15px] font-semibold text-void opacity-90"
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}
