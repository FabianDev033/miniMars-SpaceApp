import { type RunState, choices, returnCost } from "~/domain/game/engine";
import type { MapNode } from "~/domain/game/map";
import { isTuned } from "~/domain/game/progress";
import { KINDS, type StopKind, faceColor, isGoal } from "~/domain/game/rules";
import { Icon } from "../icons";
import { type View, type WorldPoint, beaconScale, nodeWorld, pathD, project } from "./view";

type Props = {
  view: View;
  run: RunState;
  camD: number;
  player: WorldPoint;
  walking: boolean;
  /** Avance de la caminata (0 a 1), para dibujar el camino que se va pisando. */
  progress: number;
  onMove: (id: string) => void;
  /** Baliza que se está mirando (para marcar la burbuja que gastaría). */
  onPreview: (id: string | null) => void;
};

type Tone = { line: string; ground: string; glow: string; opacity: number };

const TONE = {
  open: { line: "#C4BFE6", ground: "rgba(165,158,208,.14)", glow: "rgba(165,158,208,.45)", opacity: 1 },
  goal: { line: "#E3C99C", ground: "transparent", glow: "rgba(227,201,156,.35)", opacity: 1 },
  seen: { line: "#7BA9A2", ground: "transparent", glow: "transparent", opacity: 0.85 },
  idle: { line: "#8A8FAD", ground: "transparent", glow: "transparent", opacity: 0.8 },
} satisfies Record<string, Tone>;

/** Monte Sharp en el shader: centro y altura del pico. */
const SHARP = { x: 20, d: 44, top: 4.5 };

/** Lo que se dibuja encima del suelo: caminos, balizas, el jugador y los botones para moverse. */
export function TerrainOverlay({ view, run, camD, player, walking, progress, onMove, onPreview }: Props) {
  const { map } = run;
  const nodes = Object.values(map.nodes);
  const open = new Set(walking ? [] : choices(run).map((n) => n.id));
  const visited = new Set(run.path);
  const walked = new Set(run.path.slice(1).map((id, i) => `${run.path[i]}>${id}`));
  const lastStep = walking ? `${run.path[run.path.length - 2]}>${run.at}` : "";

  let idle = "";
  let openD = "";
  let walkedD = "";
  for (const n of nodes) {
    for (const id of n.next) {
      const key = `${n.id}>${id}`;
      const a = nodeWorld(n);
      const b = nodeWorld(map.nodes[id]!);
      if (key === lastStep) walkedD += pathD(view, a, b, camD, progress);
      else if (walked.has(key)) walkedD += pathD(view, a, b, camD);
      else if (n.id === run.at && open.has(id)) openD += pathD(view, a, b, camD);
      else idle += pathD(view, a, b, camD);
    }
  }

  const steps = returnCost(run);
  const beacons = nodes
    .filter((n) => walking || n.id !== run.at)
    .map((n) => ({ n, p: project(view, nodeWorld(n), camD) }))
    .filter(({ p }) => p.depth > 0.7 && p.y < view.h + 60)
    .sort((a, b) => b.p.depth - a.p.depth);

  const me = project(view, player, camD);
  const sharp = project(view, { x: SHARP.x, d: SHARP.d }, camD, SHARP.top);

  const tone = (n: MapNode): Tone =>
    open.has(n.id) ? TONE.open : isGoal(n.kind) ? TONE.goal : visited.has(n.id) ? TONE.seen : TONE.idle;

  return (
    <div className="pointer-events-none absolute inset-0">
      <span
        aria-hidden
        className="absolute -translate-x-1/2 font-mono text-[11px] tracking-[0.14em] text-soft"
        style={{ left: sharp.x, top: sharp.y - 26 }}
      >
        MOUNT SHARP
      </span>

      <svg aria-hidden className="absolute inset-0 h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={idle} stroke="#8A8FAD" strokeOpacity={0.7} strokeWidth={1.4} strokeDasharray="3 7" />
        <path d={openD} stroke="#C4BFE6" strokeWidth={2} strokeDasharray="5 7" />
        <path d={walkedD} stroke="#9FCBC4" strokeWidth={3} />
      </svg>

      {beacons.map(({ n, p }) => {
        const t = tone(n);
        const s = beaconScale(p.depth);
        return (
          <div key={n.id} aria-hidden className="absolute" style={{ left: p.x, top: p.y, opacity: t.opacity }}>
            <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${s})` }}>
              {open.has(n.id) && (
                <div className="absolute -left-[30px] -top-[10px] h-5 w-[60px] rounded-[50%] border-2 border-[#C4BFE6] motion-safe:animate-ping" />
              )}
              <div className="absolute -left-[30px] -top-[10px] h-5 w-[60px] rounded-[50%] border-[1.5px]" style={{ borderColor: t.line, background: t.ground }} />
              <div className="absolute -left-px -top-16 h-[62px] w-0.5" style={{ background: `linear-gradient(${t.line}, transparent)` }} />
              <div
                className="absolute -left-[18px] -top-[100px] flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] bg-[#0B0E17]"
                style={{ borderColor: t.line, color: t.line, boxShadow: `0 0 18px ${t.glow}` }}
              >
                <Icon name={n.kind} size={18} />
              </div>
            </div>
          </div>
        );
      })}

      <div aria-hidden className="absolute" style={{ left: me.x, top: me.y }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${Math.max(0.5, beaconScale(me.depth))})` }}>
          <div className="absolute -left-[34px] -top-3 h-6 w-[68px] rounded-[50%] border-[1.5px] border-[#9FCBC4] bg-sage/25" />
          <div className="absolute -left-px -top-[70px] h-[68px] w-0.5 bg-gradient-to-b from-[#9FCBC4] to-transparent" />
          <div className="absolute -left-[21px] -top-[112px] flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#9FCBC4] text-void shadow-[0_0_26px_rgba(159,203,196,.55)]">
            <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 12a5.5 5.5 0 0 1 11 0v4h-11zM7.5 11.5h5M10 3v3" />
            </svg>
          </div>
        </div>
      </div>

      {beacons
        .filter(({ n }) => open.has(n.id))
        .map(({ n, p }) => {
          const s = beaconScale(p.depth);
          const kind = KINDS[n.kind as StopKind];
          const after = run.o2 - 1 - returnCost(run, 1);
          const seen = run.seen[n.id] ?? [];
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                onPreview(null);
                onMove(n.id);
              }}
              onPointerEnter={() => onPreview(n.id)}
              onPointerLeave={() => onPreview(null)}
              onFocus={() => onPreview(n.id)}
              onBlur={() => onPreview(null)}
              aria-label={`${kind.name}. Cuesta 1 burbuja. ${kind.sub}${after < 0 ? " Desde ahí no te alcanza para volver." : ""}`}
              className={`go ${isGoal(n.kind) ? "goal" : kind.hidden ? "fog" : ""}`}
              style={{ left: p.x, top: p.y - 104 * s - 10 }}
            >
              <b className="flex items-center gap-2 font-display text-sm font-semibold">
                <span className={isGoal(n.kind) ? "text-[#E3C99C]" : "text-[#C4BFE6]"}>
                  <Icon name={n.kind} size={16} />
                </span>
                {kind.name}
                <span className="ml-auto flex items-center gap-1 font-sans text-xs font-medium text-[#9FCBC4]">
                  1 <Icon name="bubble" size={14} />
                </span>
              </b>
              {n.die ? (
                <span className="flex gap-1">
                  {n.die.map((f, i) =>
                    kind.hidden && !seen.includes(i) ? (
                      <span key={i} className="chip q" style={{ "--tc": "#A59ED0" } as React.CSSProperties}>
                        <Icon name="mystery" size={14} />
                      </span>
                    ) : (
                      <span key={i} className={`chip ${isTuned(n.kind, i, run.levels) ? "tuned" : ""}`} style={{ "--tc": faceColor(f) } as React.CSSProperties}>
                        <Icon name={f} size={14} />
                      </span>
                    ),
                  )}
                </span>
              ) : (
                <span className="text-xs text-soft">{kind.sub}</span>
              )}
              {after < 0 && <span className="text-xs text-[#E3A9B6]">Desde ahí no te alcanza para volver</span>}
              {after === 0 && <span className="text-xs text-[#E3A9B6]">Llegás justo para volver</span>}
            </button>
          );
        })}
    </div>
  );
}
