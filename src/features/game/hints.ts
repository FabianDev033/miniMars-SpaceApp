import { type RunState, returnCost } from "~/domain/game/engine";
import type { Face } from "~/domain/game/rules";

export type Mood = "ok" | "happy" | "worry" | "shock";

/** Frases del rover. Se elige una al azar para que no se repita siempre lo mismo. */
export const SAY = {
  start: ["Soy tu rover. Tocá una baliza para caminar hasta ahí. Cada paso gasta 1 burbuja, y volver cuesta lo mismo que ir."],
  boom: [
    "¡Ráfaga! Se voló todo lo de acá. Bueno, el polvo también es ciencia.",
    "Eso fue… mucho viento. Lo de esta parada, chau.",
    "Te dije que no tentaras a la suerte. Bueno, no te lo dije. Pero lo pensé.",
    "Tranqui, lo de la mochila sigue ahí. Lo de acá, no.",
  ],
  oops: ["Resbalaste. Respirá… pero poquito, que gastamos.", "Mirabas el horizonte, no el piso.", "Paso de baile marciano. Costó una burbuja."],
  star: ["¡Una veta! Piedrita linda.", "Sumamos. No tengo brazos pero aplaudo mentalmente.", "Bien ahí. Una más para la colección."],
  star2: ["¡Doble! Hoy estás iluminado.", "¡Eso! Muestra de libro.", "Raro y lindo, como yo."],
  star3: ["¡ÉPICO! ¿Viste eso? Decime que lo viste.", "Triple. Me voy a poner a llorar aceite.", "Esto lo cuento en el foro de rovers."],
  x2: ["¡DOBLE O NADA! Salió doble. Respirá. Bueno, no tanto.", "¡Por dos! La niebla hoy te quiere.", "Se duplicó todo. Yo no grito, pero mis ruedas sí."],
  photo: ["¡Foto! Sonreí. Ah, cierto, tenés casco.", "Esta va al álbum, en alta.", "Qué linda. La guardo en mi memoria RAM."],
  fogroll: ["Ni yo sé qué tiene ese dado…", "Cerrá los ojos. Yo no puedo, no tengo párpados.", "Que sea lo que la niebla quiera.", "Mis sensores dicen… nada. Literalmente nada."],
  bank: ["A la mochila. Lo que está ahí no se pierde.", "Decisión sabia. Aburrida, pero sabia.", "Guardado. Mi procesador respira aliviado."],
  reroll: ["¿Otra? Me gusta tu estilo.", "Ay ay ay, allá vamos…", "Tirá, tirá. Yo no miro."],
  next: ["¿Para dónde vamos? Mirá el dado de cada baliza antes de elegir.", "Elegí la próxima baliza, o volvemos con lo que hay."],
  refugio: ["¡Un refugio! Recargamos burbujas. Aire de primera, cosecha marciana."],
  shield: ["¡El escudo aguantó! Ni un grano de polvo se llevó nada.", "Placas arriba. Esa ráfaga no pasó.", "Escudo activado. Me siento invencible. Casi."],
  bossboom: ["¡La tormenta nos barrió todo! Y encima me hizo toser.", "Ráfaga de las grandes. Perdimos una burbuja.", "Casi, casi. ¿Otra vez o nos vamos?"],
  bosswin: ["¡LE GANAMOS A LA TORMENTA! Voy a contarlo en todos los foros de rovers.", "¡Tormenta vencida! Ahora volvamos, que esto no se festeja sin aire."],
} satisfies Record<string, string[]>;

export const FACE_MOOD: Record<Face, Mood> = { boom: "shock", oops: "worry", star: "happy", star2: "happy", star3: "happy", x2: "happy", photo: "happy" };

export const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

/** Lo que dice el rover cuando volvés a elegir camino. */
export function mapHint(run: RunState, after: "bank" | "boom" | "refill" | "start"): { text: string; mood: Mood } {
  const left = run.o2 - returnCost(run);
  if (run.at === run.map.goalId && !run.mission) return { text: "La tormenta sigue ahí. Otra vez será. Volvamos con lo que hay.", mood: "worry" };
  if (run.at === run.map.goalId) return { text: "¡Misión cumplida! Ahora a casa, que el álbum no se llena solo.", mood: "happy" };
  if (left < 0) return { text: "Ya no nos alcanza el aire para volver. Si querés, pido rescate… pero perdemos las estrellas.", mood: "worry" };
  if (left <= 1 && run.at !== run.map.baseId)
    return { text: "Ojo: con lo que queda justo te alcanza para volver. Una burbuja más y no llegamos.", mood: "worry" };
  if (after === "start") return { text: SAY.start[0]!, mood: "ok" };
  if (after === "refill") return { text: SAY.refugio[0]!, mood: "happy" };
  return { text: pick(after === "bank" ? SAY.bank : SAY.next), mood: "ok" };
}
