import { type RunState, returnCost } from "~/domain/game/engine";
import { RESERVE_MIN } from "~/domain/game/rules";

/** Lo que dice el rover mientras elegís a dónde ir. */
export function roverHint(run: RunState) {
  const here = run.map.nodes[run.at]!;
  const after = run.o2 - returnCost(run);
  if (here.next.length === 0) return run.objective ? "Ya tenés los nódulos. Ahora toca volver a la base." : "Hasta acá llega el camino. Tocá Volver a la base.";
  if (here.kind === "base") return "Elegí a dónde ir. Cada baliza dice cuánto oxígeno cuesta llegar.";
  if (after < RESERVE_MIN) return "Ya estás por debajo de la reserva. Si seguís, volver va a ser muy justo.";
  if (after < RESERVE_MIN + 30) return "Ojo: un lugar más y la vuelta te deja por debajo de la reserva.";
  return `Podés seguir o volver ahora con ${after} min. Vos decidís.`;
}
