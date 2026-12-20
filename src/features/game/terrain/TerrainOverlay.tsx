import { type RunState, choices, returnCost } from "~/domain/game/engine";
import type { MapNode } from "~/domain/game/map";
import { isTuned } from "~/domain/game/progress";
import { KINDS, type StopKind, faceColor, isGoal } from "~/domain/game/rules";
import { Icon } from "../icons";
import { useRelief } from "./relief";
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

type Tone = { c: string; opacity: number };

const TONE = {
  open: { c: "#ECEAF4", opacity: 1 },
  goal: { c: "#E3C99C", opacity: 0.95 },
  seen: { c: "#9FCBC4", opacity: 0.8 },
  idle: { c: "#9A9CB6", opacity: 0.85 },
} satisfies Record<string, Tone>;

/** Alto de la baliza (del suelo a la punta de la placa) a escala 1. */
const BEACON_H = 100;

/** Baliza de verdad: trípode apoyado en el suelo, mástil, placa con el ícono y una luz arriba. */
function Beacon({ kind, tone, open, scale }: { kind: MapNode["kind"]; tone: Tone; open: boolean; scale: number }) {
  return (
    <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})`, color: tone.c }}>
      <svg className="absolute -left-[30px] -top-[100px] overflow-visible" width="60" height="110" viewBox="-30 -100 60 110" fill="none" aria-hidden>
        <ellipse cx="0" cy="0" rx="20" ry="5.5" fill="rgba(5,6,12,.45)" />
        <ellipse className={open ? "bk-breathe" : undefined} cx="0" cy="0" rx="24" ry="6.5" stroke="currentColor" strokeOpacity={open ? 0.9 : 0.45} strokeWidth="1" />
        <path d="M0 -30L-12 1M0 -30L12 1M0 -30L2 4" stroke="currentColor" strokeOpacity=".75" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M0 -30V-72" stroke="currentColor" strokeOpacity=".8" strokeWidth="1.6" />
        <path d="M-4 -30h8" stroke="currentColor" strokeOpacity=".8" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="bk-plate absolute -left-[13px] -top-[98px] flex h-[26px] w-[26px] items-center justify-center rounded-[4px] border border-current bg-[rgba(9,10,19,.92)]">
        <Icon name={kind} size={15} />
      </span>
      <span className={`absolute -left-[2px] -top-[104px] h-1 w-1 rounded-[1px] bg-current ${open ? "bk-lamp" : "opacity-60"}`} />
    </div>
  );
}

/** Monte Sharp en el shader: centro y altura del pico. */
const SHARP = { x: 20, d: 44, top: 4.5 };

/** Lo que se dibuja encima del suelo: caminos, balizas, el jugador y los botones para moverse. */
export function TerrainOverlay({ view, run, camD, player, walking, progress, onMove, onPreview }: Props) {
  useRelief(); // al llegar el relieve real, las balizas se vuelven a apoyar en el suelo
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
        <path d={idle} stroke="#ECEAF4" strokeOpacity={0.3} strokeWidth={1} strokeDasharray="1 6" />
        <path className="path-flow" d={openD} stroke="#ECEAF4" strokeOpacity={0.8} strokeWidth={1.4} strokeDasharray="4 4" />
        <path d={walkedD} stroke="#9FCBC4" strokeWidth={2} />
      </svg>

      {beacons.map(({ n, p }) => {
        const t = tone(n);
        return (
          <div key={n.id} aria-hidden className="absolute" style={{ left: p.x, top: p.y, opacity: open.has(n.id) ? 1 : Math.min(t.opacity, Math.max(0.45, 1.8 / p.depth)) }}>
            <Beacon kind={n.kind} tone={t} open={open.has(n.id)} scale={beaconScale(p.depth)} />
          </div>
        );
      })}

      <div aria-hidden className="absolute" style={{ left: me.x, top: me.y }}>
        <div className="absolute left-0 top-0 origin-top-left text-[#9FCBC4]" style={{ transform: `scale(${Math.max(0.55, beaconScale(me.depth))})` }}>
          <svg className="absolute -left-[34px] -top-[60px] overflow-visible" width="68" height="70" viewBox="-34 -60 68 70" fill="none" aria-hidden>
            <ellipse cx="0" cy="0" rx="26" ry="7" fill="rgba(159,203,196,.12)" stroke="currentColor" strokeWidth="1" />
            <path d="M-32 0h-6M32 0h6M0 -9v-4M0 9v4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M0 0V-30" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <span className="absolute -left-[15px] -top-[60px] flex h-[30px] w-[30px] items-center justify-center rounded-[5px] bg-[#9FCBC4] text-void">
            <Icon name="astro" size={17} />
          </span>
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
              style={{ left: p.x, top: p.y - (BEACON_H + 6) * s - 8 }}
            >
              <b className="flex items-center gap-[7px] font-display text-[13px] font-semibold">
                <span className={`flex ${isGoal(n.kind) ? "text-[#E3C99C]" : "text-soft"}`}>
                  <Icon name={n.kind} size={15} />
                </span>
                {kind.name}
                <span className="ml-auto pl-3 font-mono text-[11px] font-medium tracking-[0.04em] text-[#9FCBC4]">−1 O₂</span>
              </b>
              {n.die ? (
                <span className="flex gap-[3px]">
                  {n.die.map((f, i) =>
                    kind.hidden && !seen.includes(i) ? (
                      <span key={i} className="chip q" title="Cara sin descubrir">
                        <i />
                      </span>
                    ) : (
                      <span key={i} className={`chip ${isTuned(n.kind, i, run.levels) ? "tuned" : ""}`} style={{ "--tc": faceColor(f) } as React.CSSProperties}>
                        <Icon name={f} size={13} />
                      </span>
                    ),
                  )}
                </span>
              ) : (
                <span className="text-[11.5px] text-muted">{kind.sub}</span>
              )}
              {after < 0 && <span className="text-[11.5px] text-[#E3A9B6]">Desde ahí no te alcanza para volver</span>}
              {after === 0 && <span className="text-[11.5px] text-[#E3A9B6]">Llegás justo para volver</span>}
            </button>
          );
        })}
    </div>
  );
}
