import type { Stop } from "./stops";

type Props = { stops: Stop[]; selectedId: string; onSelect: (id: string) => void };

const W = 360;
const H = 240;

/** Mapa esquemático del sector boxwork con las posiciones del dataset (en %). */
export function SectorMap({ stops, selectedId, onSelect }: Props) {
  const pos = (s: Stop) => ({ x: (s.map.x / 100) * W, y: (s.map.y / 100) * H });
  const historic = stops.filter((s) => s.historic && !s.excluded);
  const detour = stops.filter((s) => !s.historic);
  const path = (list: Stop[]) => list.map((s, i) => `${i === 0 ? "M" : "L"}${pos(s).x} ${pos(s).y}`).join(" ");
  const lastHistoric = historic[historic.length - 1];

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-line bg-[#0E0F1C]" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <pattern id="sector-dots" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="5" r="1" fill="#3A3048" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#sector-dots)" />
        {stops
          .filter((s) => s.excluded)
          .map((s) => (
            <circle key={s.id} cx={pos(s).x} cy={pos(s).y} r="30" fill="#E3A9B6" fillOpacity="0.06" stroke="#E3A9B6" strokeOpacity="0.55" strokeDasharray="3 5" />
          ))}
        <path d={path(historic)} fill="none" stroke="#9FCBC4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {lastHistoric && detour.length > 0 && (
          <path d={path([lastHistoric, ...detour])} fill="none" stroke="#C4BFE6" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
        )}
      </svg>
      {stops.map((s) => {
        const p = pos(s);
        const active = s.id === selectedId;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s.id)}
            aria-label={`Parada ${s.number}: ${s.title}`}
            aria-pressed={active}
            className={`absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-display text-[13px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink ${
              active ? "bg-ink text-void shadow-[0_0_0_6px_rgba(236,234,244,0.12)]" : s.excluded ? "border border-[#E3A9B6]/60 bg-void text-[#E3A9B6]" : "border border-line-strong bg-void text-ink hover:border-ink"
            }`}
            style={{ left: `${s.map.x}%`, top: `${s.map.y}%` }}
          >
            {s.number}
          </button>
        );
      })}
      <div className="pointer-events-none absolute bottom-2.5 left-3 flex gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-3.5 rounded bg-[#9FCBC4]" />Ruta de Curiosity</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-3.5 rounded bg-[#C4BFE6]" />Desvío simulado</span>
      </div>
    </div>
  );
}
