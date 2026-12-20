import { useEffect, useRef } from "react";
import { type RunState, atBoss, busted, canBank, canRoll, returnCost } from "~/domain/game/engine";
import { isTuned } from "~/domain/game/progress";
import { BOSS_TARGET, type Face, FACES, KINDS, type StopKind, TIERS, faceColor, isGoal } from "~/domain/game/rules";
import { Icon } from "./icons";

export type Rolling = { index: number; face: Face; tense: boolean };

type Props = {
  run: RunState;
  rolling: Rolling | null;
  /** Hay una foto por mostrar: los botones esperan a que la cierres. */
  photoWait: boolean;
  onRoll: () => void;
  onBank: () => void;
  onLeave: () => void;
};

/** Cara del cubo que queda al frente para cada índice del dado, y cómo girarlo para verla. */
const PLACE = ["", "rotateY(90deg)", "rotateY(180deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"];
const SHOW: [number, number][] = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]];
const LILAC = "#A59ED0";

/** Panel de la parada: el dado 3D, sus caras, lo que está en juego y arriesgar o guardar. */
export function StopPanel({ run, rolling, photoWait, onRoll, onBank, onLeave }: Props) {
  const node = run.map.nodes[run.at]!;
  const kind = KINDS[node.kind as StopKind];
  const die = node.die ?? [];
  const seen = run.seen[run.at] ?? [];
  const hidden = (i: number) => Boolean(kind.hidden) && !seen.includes(i);
  const spin = useRef({ x: 0, y: 0 });
  const cube = useRef<HTMLDivElement>(null);
  const rollBtn = useRef<HTMLButtonElement>(null);
  const bankBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!rolling || !cube.current) return;
    const [tx, ty] = SHOW[rolling.index]!;
    spin.current = { x: Math.ceil(spin.current.x / 360) * 360 + 720 + tx, y: Math.ceil(spin.current.y / 360) * 360 + 720 + ty };
    cube.current.style.transform = `rotateX(${spin.current.x}deg) rotateY(${spin.current.y}deg)`;
  }, [rolling]);

  const last = !rolling && run.roll ? run.roll : null;
  const lastFace = last ? FACES[last.face] : null;
  const boom = last !== null && busted(run);
  const shielded = last?.shielded === true;
  const won = last?.won === true;
  const boss = atBoss(run);
  const ready = canRoll(run) && !rolling && !photoWait;
  const firstRoll = run.roll === null;

  useEffect(() => {
    if (rolling || photoWait) return;
    (firstRoll ? rollBtn.current : bankBtn.current ?? rollBtn.current)?.focus({ preventScroll: true });
  }, [rolling, photoWait, firstRoll, run.roll]);

  const booms = die.filter((f) => f === "boom").length;
  const knownBooms = die.filter((f, i) => f === "boom" && seen.includes(i)).length;
  let hint = "";
  if (rolling) hint = rolling.tense ? "…" : "Rodando…";
  else if (photoWait) hint = "¡Foto!";
  else if (firstRoll) hint = "Tocá el dado para tirar";
  else if (won) hint = "Ahora volvé a la base para cobrar el premio.";
  else if (boom && boss) hint = `Te quedan ${run.o2} burbujas y volver cuesta ${returnCost(run)}.`;
  else if (boom) hint = "Lo de la mochila sigue a salvo.";
  else if (shielded) hint = run.shield ? `El escudo aguantó. Le queda ${run.shield}.` : "El escudo aguantó. Ya no le quedan.";
  else if (boss) hint = `2 caras de 6 son polvo. Te faltan ${BOSS_TARGET - run.pot}.`;
  else if (kind.hidden) hint = knownBooms ? `Ya viste ${knownBooms} cara${knownBooms > 1 ? "s" : ""} de polvo. ¿Habrá más?` : "¿Cuántas caras de polvo tiene? Ni idea.";
  else if (booms === 0) hint = "Este dado no tiene polvo, pero cada resbalón gasta una burbuja.";
  else hint = `Si arriesgás, ${booms === 1 ? "1 cara de 6 te hace" : `${booms} caras de 6 te hacen`} perder lo de acá.`;

  const glow = lastFace ? { "--gc": faceColor(last!.face), "--gs": lastFace.tier === "legendario" ? "28px" : lastFace.tier === "epico" ? "20px" : "12px" } : {};

  return (
    <section
      aria-label={`Parada: ${kind.name}`}
      className={`stop card absolute right-7 top-1/2 flex w-[316px] -translate-y-1/2 flex-col gap-3.5 !px-[18px] !pb-4 !pt-[18px] ${kind.hidden ? "fog" : ""} ${boss ? "boss" : ""}`}
    >
      <div>
        <span className="k flex items-center gap-1.5">
          <span className="kind" style={{ "--kc": isGoal(node.kind) ? "#E3C99C" : "#B9B6CC" } as React.CSSProperties}>
            <Icon name={node.kind} size={13} />
          </span>
          Parada · capa {node.layer}
        </span>
        <h2 className="m-0 mt-1 font-display text-xl font-semibold">{kind.name}</h2>
      </div>
      <p className="-mt-1.5 text-[12.5px] leading-snug text-soft">{kind.sub}</p>
      {boss && (
        <div className="flex w-full flex-col gap-1.5" role="meter" aria-label="Tormenta" aria-valuemin={0} aria-valuemax={BOSS_TARGET} aria-valuenow={run.boss ? BOSS_TARGET : run.pot}>
          <div className="k flex justify-between">
            <span>Tormenta</span>
            <span>{run.boss ? "vencida" : `${run.pot} de ${BOSS_TARGET}`}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-[1px] bg-white/[.1]">
            <i className="block h-full bg-[#E3C99C] transition-[width] duration-500" style={{ width: `${Math.min(100, ((run.boss ? BOSS_TARGET : run.pot) / BOSS_TARGET) * 100)}%` }} />
          </div>
        </div>
      )}

      <div className="flex justify-between">
        {die.map((f, i) =>
          hidden(i) ? (
            <span key={i} className="chip lg q" title="Cara sin descubrir">
              <i />
            </span>
          ) : (
            <span
              key={i}
              className={`chip lg ${last?.index === i ? "hit" : ""} ${isTuned(node.kind, i, run.levels) ? "tuned" : ""}`}
              style={{ "--tc": faceColor(f) } as React.CSSProperties}
              title={`${TIERS[FACES[f].tier].name} · ${FACES[f].name}: ${FACES[f].what}`}
            >
              <Icon name={f} size={16} />
            </span>
          ),
        )}
      </div>

      <div className="diewrap self-center" style={glow as React.CSSProperties}>
        <button ref={rollBtn} type="button" onClick={onRoll} disabled={!ready || !firstRoll} aria-label="Tirar el dado" className={`diebtn ${ready && firstRoll ? "idle" : ""}`}>
          <div ref={cube} className={`die ${rolling?.tense ? "slow" : ""}`}>
            {die.map((f, i) =>
              hidden(i) ? (
                <div key={`q${i}`} className="face q" style={{ transform: `${PLACE[i]} translateZ(44px)`, "--tc": LILAC } as React.CSSProperties}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </div>
              ) : (
                <div key={`f${i}`} className="face" style={{ transform: `${PLACE[i]} translateZ(44px)`, "--tc": faceColor(f) } as React.CSSProperties}>
                  <Icon name={f} size={32} />
                  {FACES[f].name}
                </div>
              ),
            )}
          </div>
        </button>
      </div>

      <div className="-mt-2 min-h-[18px] self-center">
        {lastFace && (
          <span key={`${run.rng}`} className="tier" style={{ "--tc": shielded ? "#9FCBC4" : faceColor(last!.face) } as React.CSSProperties}>
            {shielded ? "ESCUDO · POLVO BLOQUEADO" : won ? "TORMENTA VENCIDA" : `${TIERS[lastFace.tier].name.toUpperCase()} · ${lastFace.name}`}
          </span>
        )}
      </div>

      <hr className="m-0 border-0 border-t border-white/[.13]" />
      <p key={run.pot} className={`pot ${run.pot ? "bump" : ""} m-0 flex min-h-[30px] items-center justify-between`}>
        <span className="k">En juego acá</span>
        <span className="flex items-center gap-1.5 text-[#E3C99C]">
          <b className={`font-display text-[26px] font-semibold leading-none ${boom && run.lost ? "text-[#EE7681] line-through" : ""}`}>{boom ? run.lost : run.pot}</b>
          <Icon name="star" size={16} />
        </span>
      </p>

      {!rolling && !photoWait && !firstRoll && (
        <div className="flex w-full gap-2">
          {won ? (
            <button type="button" autoFocus onClick={onLeave} className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#9FCBC4] bg-[#9FCBC4] text-[13.5px] font-semibold text-void hover:bg-[#B4DAD4] disabled:opacity-50">
              Seguir
            </button>
          ) : boom && boss ? (
            <>
              <button type="button" onClick={onRoll} disabled={!ready} className="min-h-[42px] flex-1 rounded-lg border border-white/[.24] text-[13.5px] font-semibold hover:border-white/50 hover:bg-white/[.04] disabled:opacity-50">
                Reintentar
              </button>
              <button ref={bankBtn} type="button" onClick={onLeave} className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#9FCBC4] bg-[#9FCBC4] text-[13.5px] font-semibold text-void hover:bg-[#B4DAD4] disabled:opacity-50">
                Retirarse
              </button>
            </>
          ) : boom ? (
            <button type="button" onClick={onLeave} className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#9FCBC4] bg-[#9FCBC4] text-[13.5px] font-semibold text-void hover:bg-[#B4DAD4] disabled:opacity-50">
              Seguir
            </button>
          ) : (
            <>
              <button type="button" onClick={onRoll} disabled={!ready} className="min-h-[42px] flex-1 rounded-lg border border-white/[.24] text-[13.5px] font-semibold hover:border-white/50 hover:bg-white/[.04] disabled:opacity-50">
                Arriesgar otra
              </button>
              <button
                ref={bankBtn}
                type="button"
                onClick={onBank}
                disabled={!canBank(run)}
                className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#9FCBC4] bg-[#9FCBC4] text-[13.5px] font-semibold text-void hover:bg-[#B4DAD4] disabled:opacity-50"
              >
                {boss ? "Retirarse con" : "Guardar"} {run.pot} <Icon name="star" size={16} />
              </button>
            </>
          )}
        </div>
      )}
      <p className="-mt-1 text-center text-xs leading-snug text-muted">{hint}</p>
    </section>
  );
}
