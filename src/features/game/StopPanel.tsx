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
      className={`stop card absolute right-7 top-1/2 flex w-[340px] -translate-y-1/2 flex-col items-center gap-3.5 !rounded-[20px] !p-5 ${kind.hidden ? "fog" : ""} ${boss ? "boss" : ""}`}
    >
      <h2 className="m-0 flex items-center gap-2.5 font-display text-xl font-semibold">
        <span className="kind" style={{ "--kc": isGoal(node.kind) ? "#E3C99C" : "#C4BFE6" } as React.CSSProperties}>
          <Icon name={node.kind} size={22} />
        </span>
        {kind.name}
      </h2>
      <p className="-mt-2 text-center text-[13px] text-soft">{kind.sub}</p>
      {boss && (
        <div className="flex w-full flex-col gap-1.5" role="meter" aria-label="Tormenta" aria-valuemin={0} aria-valuemax={BOSS_TARGET} aria-valuenow={run.boss ? BOSS_TARGET : run.pot}>
          <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            <span>Tormenta</span>
            <span>{run.boss ? "vencida" : `${run.pot} de ${BOSS_TARGET}`}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#262A40]">
            <i className="block h-full bg-[#E3C99C] transition-[width] duration-500" style={{ width: `${Math.min(100, ((run.boss ? BOSS_TARGET : run.pot) / BOSS_TARGET) * 100)}%` }} />
          </div>
        </div>
      )}

      <div className="flex gap-1.5">
        {die.map((f, i) =>
          hidden(i) ? (
            <span key={i} className="chip lg q" style={{ "--tc": LILAC } as React.CSSProperties} title="Cara sin descubrir">
              <Icon name="mystery" size={16} />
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

      <div className="diewrap" style={glow as React.CSSProperties}>
        <button ref={rollBtn} type="button" onClick={onRoll} disabled={!ready || !firstRoll} aria-label="Tirar el dado" className={`diebtn ${ready && firstRoll ? "idle" : ""}`}>
          <div ref={cube} className={`die ${rolling?.tense ? "slow" : ""}`}>
            {die.map((f, i) =>
              hidden(i) ? (
                <div key={`q${i}`} className="face q" style={{ transform: `${PLACE[i]} translateZ(52px)`, "--tc": LILAC } as React.CSSProperties}>
                  <Icon name="mystery" size={48} />
                </div>
              ) : (
                <div key={`f${i}`} className="face" style={{ transform: `${PLACE[i]} translateZ(52px)`, "--tc": faceColor(f) } as React.CSSProperties}>
                  <Icon name={f} size={40} />
                  {FACES[f].name}
                </div>
              ),
            )}
          </div>
        </button>
      </div>

      <div className="min-h-5">
        {lastFace && (
          <span key={`${run.rng}`} className="tier" style={{ "--tc": shielded ? "#9FCBC4" : faceColor(last!.face) } as React.CSSProperties}>
            {shielded ? "ESCUDO · POLVO BLOQUEADO" : won ? "TORMENTA VENCIDA" : `${TIERS[lastFace.tier].name.toUpperCase()} · ${lastFace.name}`}
          </span>
        )}
      </div>

      <p key={run.pot} className={`pot ${run.pot ? "bump" : ""} flex min-h-[26px] items-center gap-2 font-display text-[15px] font-semibold text-soft`}>
        En juego acá
        <b className={`text-2xl ${boom && run.lost ? "text-[#EE7681] line-through" : "text-[#E3C99C]"}`}>{boom ? run.lost : run.pot}</b>
        <span className="text-[#E3C99C]">
          <Icon name="star" />
        </span>
      </p>

      {!rolling && !photoWait && !firstRoll && (
        <div className="flex w-full gap-2.5">
          {won ? (
            <button type="button" autoFocus onClick={onLeave} className="min-h-12 flex-1 rounded-xl border border-[#9FCBC4] bg-[#12292A] font-semibold text-[#DDF0EC] hover:bg-[#173335]">
              Seguir
            </button>
          ) : boom && boss ? (
            <>
              <button type="button" onClick={onRoll} disabled={!ready} className="min-h-12 flex-1 rounded-xl border border-lilac bg-[#171629] font-semibold hover:bg-[#1F1D36]">
                Reintentar
              </button>
              <button ref={bankBtn} type="button" onClick={onLeave} className="min-h-12 flex-1 rounded-xl border border-[#9FCBC4] bg-[#12292A] font-semibold text-[#DDF0EC] hover:bg-[#173335]">
                Retirarse
              </button>
            </>
          ) : boom ? (
            <button type="button" onClick={onLeave} className="min-h-12 flex-1 rounded-xl border border-lilac bg-[#171629] font-semibold hover:bg-[#1F1D36]">
              Seguir
            </button>
          ) : (
            <>
              <button type="button" onClick={onRoll} disabled={!ready} className="min-h-12 flex-1 rounded-xl border border-lilac bg-[#171629] font-semibold hover:bg-[#1F1D36]">
                Arriesgar otra
              </button>
              <button
                ref={bankBtn}
                type="button"
                onClick={onBank}
                disabled={!canBank(run)}
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#9FCBC4] bg-[#12292A] font-semibold text-[#DDF0EC] hover:bg-[#173335]"
              >
                {boss ? "Retirarse con" : "Guardar"} {run.pot} <Icon name="star" size={16} />
              </button>
            </>
          )}
        </div>
      )}
      <p className="-mt-1 text-center text-xs text-muted">{hint}</p>
    </section>
  );
}
