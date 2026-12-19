import { type RunState, choices } from "~/domain/game/engine";
import type { MapNode } from "~/domain/game/map";
import { KIND_LABEL, KindIcon } from "./nodeStyle";

type Props = { run: RunState; onMove: (id: string) => void };

/** Posición en % dentro del mapa: base abajo, objetivo arriba. */
function place(node: MapNode, layers: number) {
  const top = 90 - (node.layer / (layers - 1)) * 80;
  const left = 8 + node.x * 84;
  return { left, top };
}

/** El mapa de la salida: capas de lugares unidas por caminos. */
export function RunMap({ run, onMove }: Props) {
  const { map } = run;
  const layers = map.layers.length;
  const available = new Set(choices(run).map((n) => n.id));
  const visited = new Set(run.path);
  const walkedEdges = new Set(run.path.slice(1).map((id, i) => `${run.path[i]}>${id}`));
  const nodes = Object.values(map.nodes);

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-line bg-[#0C0D19]">
      <div
        aria-hidden
        className="absolute inset-0 opacity-70"
        style={{ backgroundImage: "radial-gradient(#2E2A40 1px, transparent 1.2px)", backgroundSize: "14px 14px" }}
      />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {nodes.flatMap((n) =>
          n.next.map((id) => {
            const a = place(n, layers);
            const b = place(map.nodes[id]!, layers);
            const key = `${n.id}>${id}`;
            const walked = walkedEdges.has(key);
            const open = n.id === run.at && available.has(id);
            return (
              <line
                key={key}
                x1={a.left}
                y1={a.top}
                x2={b.left}
                y2={b.top}
                stroke={walked ? "#7BA9A2" : open ? "#A59ED0" : "#262A40"}
                strokeWidth={walked ? 2.2 : open ? 1.8 : 1.2}
                strokeDasharray={open ? "4 5" : undefined}
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
              />
            );
          }),
        )}
      </svg>

      {nodes.map((n) => {
        const { left, top } = place(n, layers);
        const here = n.id === run.at;
        const open = available.has(n.id);
        const seen = visited.has(n.id);
        const tone = here
          ? "bg-sage text-void shadow-[0_0_0_8px_rgba(123,169,162,0.18)]"
          : open
            ? "border border-lilac bg-[#171629] text-[#D6D2F0] hover:bg-[#211F38] shadow-[0_0_0_6px_rgba(165,158,208,0.12)]"
            : seen
              ? "border border-sage/50 bg-[#111C1E] text-sage"
              : n.kind === "objetivo"
                ? "border border-[#D7B98A]/60 bg-void text-[#E3C99C]"
                : "border border-line bg-void text-faint";
        return (
          <button
            key={n.id}
            type="button"
            disabled={!open}
            onClick={() => onMove(n.id)}
            aria-label={`${KIND_LABEL[n.kind]}${open ? `, ${n.walk} minutos` : ""}${here ? ", estás acá" : ""}`}
            className={`group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default ${tone}`}
            style={{ left: `${left}%`, top: `${top}%` }}
          >
            <KindIcon kind={n.kind} />
            {open && (
              <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-void/90 px-2 py-1 text-[11px] text-soft">
                {KIND_LABEL[n.kind]} · {n.walk} min
              </span>
            )}
            {here && n.kind !== "base" && (
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap text-[11px] text-sage">Estás acá</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
