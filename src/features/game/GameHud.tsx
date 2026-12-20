import { type RunState, returnCost, tankOf } from "~/domain/game/engine";
import { TRIPS } from "~/domain/game/progress";
import { Icon } from "./icons";
import { daytimeFor, devilsFor, solFor } from "./terrain/daytime";
import { atBoss } from "~/domain/game/engine";

type Props = {
  run: RunState;
  /** Baliza que se está mirando: se marca la burbuja que gastaría. */
  previewing: boolean;
  albumCount: number;
  /** Hay fotos nuevas sin mirar. */
  albumFresh: boolean;
  sound: boolean;
  onToggleSound: () => void;
  onAlbum: () => void;
  onHelp: () => void;
  onExit: () => void;
};

/** Qué es cada burbuja: llena, reservada para volver, la que gastarías, o la que te falta. */
export function bubbleStates(o2: number, need: number, previewing: boolean, tank = 10) {
  const spend = previewing ? 1 : 0;
  const have = o2 - spend;
  return Array.from({ length: tank }, (_, i) => {
    if (i < o2) return i >= have ? "full blink" : i >= have - need ? "back" : "full";
    return i < need + spend && have < need ? "short" : "empty";
  });
}

/** HUD del casco: oxígeno en burbujas, estrellas en la mochila, álbum, sonido y ayuda. */
export function GameHud({ run, previewing, albumCount, albumFresh, sound, onToggleSound, onAlbum, onHelp, onExit }: Props) {
  const steps = returnCost(run);
  const left = run.o2 - steps;
  const trip = TRIPS[run.trip]!;
  const label = run.path.length === 1 ? `${run.o2} burbujas` : left >= 0 ? `volver cuesta ${steps} · te sobran ${left}` : `te faltan ${-left} para volver`;
  const iconBtn =
    "pointer-events-auto flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-[#343852] bg-[rgba(11,14,23,.92)] px-3 text-soft hover:border-lilac hover:text-ink";

  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-4">
        <span className="absolute left-0 top-0 h-[60px] w-[60px] border-l-2 border-t-2 border-[#3E4A63]/70" />
        <span className="absolute right-0 top-0 h-[60px] w-[60px] border-r-2 border-t-2 border-[#3E4A63]/70" />
        <span className="absolute bottom-0 left-0 h-[60px] w-[60px] border-b-2 border-l-2 border-[#3E4A63]/70" />
        <span className="absolute bottom-0 right-0 h-[60px] w-[60px] border-b-2 border-r-2 border-[#3E4A63]/70" />
      </div>

      <div className="pointer-events-none absolute inset-x-7 top-6 flex items-start justify-between gap-4">
        <div className="card pointer-events-auto" role="meter" aria-label="Oxígeno" aria-valuemin={0} aria-valuemax={tankOf(run)} aria-valuenow={run.o2} aria-valuetext={`${run.o2} burbujas, ${label}`}>
          <div className="flex items-baseline gap-2.5 font-display text-[13px] font-semibold text-soft">
            Oxígeno <small className="font-sans text-xs font-normal text-muted">{label}</small>
          </div>
          <div className="mt-2 flex gap-1.5">
            {bubbleStates(run.o2, returnCost(run, previewing ? 1 : 0), previewing, tankOf(run)).map((c, i) => (
              <span key={i} className={`bb ${c}`} />
            ))}
          </div>
        </div>

        <button type="button" onClick={onExit} className="pointer-events-auto mt-2 rounded px-2 py-1 font-mono text-xs tracking-[0.12em] text-muted hover:text-ink" aria-label="Salir al inicio">
          MINIMARS · SECTOR BOXWORK
          <span className="mt-1 block text-[11px] text-muted/80">
            SOL {solFor(run.seed)} · {daytimeFor(run.seed).clock} {daytimeFor(run.seed).name.toUpperCase()}
            {atBoss(run) || TRIPS[run.trip]?.name === "Paso del viento" ? " · TORMENTA" : devilsFor(run.seed) ? " · REMOLINOS" : ""}
          </span>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="card pointer-events-auto flex min-w-[150px] flex-col !px-3.5 !py-2">
            <small className="font-mono text-[10px] tracking-[0.14em] text-muted">
              SALIDA {run.trip + 1} DE {TRIPS.length}
            </small>
            <b className="font-display text-sm font-semibold">{trip.name}</b>
            {run.levels.shield > 0 && (
              <span className="mt-0.5 flex items-center gap-1 text-xs text-[#9FCBC4]" title="Polvos que todavía para el escudo">
                <Icon name="shield" size={14} /> {run.shield}
              </span>
            )}
          </div>
          <div className="card pointer-events-auto flex items-center gap-2 font-display text-[22px] font-bold text-[#E3C99C]" title="Estrellas guardadas en la mochila">
            <Icon name="star" size={22} />
            <div className="leading-tight">
              {run.bag}
              <small className="block font-sans text-xs font-normal text-muted">en la mochila</small>
            </div>
          </div>
          <button type="button" onClick={onAlbum} className={`${iconBtn} relative`} aria-label={`Álbum, ${albumCount} fotos${albumFresh ? ", hay nuevas" : ""}`}>
            <Icon name="photo" />
            {albumCount}
            {albumFresh && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#9FCBC4]" />}
          </button>
          <button type="button" onClick={onToggleSound} className={iconBtn} aria-label={sound ? "Silenciar" : "Activar sonido"}>
            <Icon name={sound ? "soundOn" : "soundOff"} />
          </button>
          <button type="button" onClick={onHelp} className={iconBtn} aria-label="Cómo se juega">
            <Icon name="help" />
          </button>
        </div>
      </div>
    </>
  );
}
