import { type RunState, atBoss, returnCost, tankOf } from "~/domain/game/engine";
import { TRIPS } from "~/domain/game/progress";
import { Icon } from "./icons";
import { daytimeFor, devilsFor, solFor } from "./terrain/daytime";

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
  const iconBtn = "pointer-events-auto relative flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md px-2 font-mono text-xs text-soft hover:bg-white/[.07] hover:text-ink";
  const weather = atBoss(run) || trip.name === "Paso del viento" ? " · tormenta" : devilsFor(run.seed) ? " · remolinos" : "";
  const day = daytimeFor(run.seed);

  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[130px] bg-gradient-to-b from-[rgba(7,8,15,.7)] to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[170px] bg-gradient-to-t from-[rgba(7,8,15,.65)] to-transparent" />

      <div className="pointer-events-none absolute inset-x-7 top-[22px] flex items-start gap-7">
        <div className="pointer-events-auto flex flex-col gap-[7px]" role="meter" aria-label="Oxígeno" aria-valuemin={0} aria-valuemax={tankOf(run)} aria-valuenow={run.o2} aria-valuetext={`${run.o2} burbujas, ${label}`}>
          <span className="k">Oxígeno</span>
          <div className="flex gap-[3px]">
            {bubbleStates(run.o2, returnCost(run, previewing ? 1 : 0), previewing, tankOf(run)).map((c, i) => (
              <span key={i} className={`bb ${c}`} />
            ))}
          </div>
          <span className={`text-[11.5px] ${left < 0 && run.path.length > 1 ? "text-[#E3A9B6]" : "text-soft"}`}>{label}</span>
        </div>
        <span aria-hidden className="w-px self-stretch bg-white/[.13]" />
        <div className="flex flex-col gap-[7px]">
          <span className="k">
            Salida {run.trip + 1} de {TRIPS.length}
          </span>
          <b className="font-display text-sm font-semibold">{trip.name}</b>
          {run.levels.shield > 0 && (
            <span className="-mt-0.5 flex items-center gap-1 text-[11.5px] text-[#9FCBC4]" title="Polvos que todavía para el escudo">
              <Icon name="shield" size={13} /> escudo {run.shield}
            </span>
          )}
        </div>
        <span aria-hidden className="w-px self-stretch bg-white/[.13]" />
        <div className="flex flex-col gap-[7px]" title="Estrellas guardadas en la mochila">
          <span className="k">Mochila</span>
          <span className="flex items-center gap-1.5 font-display text-xl font-semibold leading-none text-[#E3C99C]">
            {run.bag} <Icon name="star" size={16} />
          </span>
        </div>

        <button type="button" onClick={onExit} className="pointer-events-auto mx-auto rounded px-2 py-0.5 text-center hover:[&>span]:text-ink" aria-label="Salir al inicio">
          <span className="k block !text-[rgba(236,234,244,.55)]">MiniMars · Sector boxwork</span>
          <span className="k mt-[5px] block">
            Sol {solFor(run.seed)} · {day.clock} {day.name}
            {weather}
          </span>
        </button>

        <div className="flex gap-0.5">
          <button type="button" onClick={onAlbum} className={iconBtn} aria-label={`Álbum, ${albumCount} fotos${albumFresh ? ", hay nuevas" : ""}`}>
            <Icon name="photo" size={17} />
            {albumCount}
            {albumFresh && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#9FCBC4]" />}
          </button>
          <button type="button" onClick={onToggleSound} className={iconBtn} aria-label={sound ? "Silenciar" : "Activar sonido"}>
            <Icon name={sound ? "soundOn" : "soundOff"} size={17} />
          </button>
          <button type="button" onClick={onHelp} className={iconBtn} aria-label="Cómo se juega">
            <Icon name="help" size={17} />
          </button>
        </div>
      </div>
    </>
  );
}
