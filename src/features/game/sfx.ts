/**
 * Sonidos del juego, sintetizados con Web Audio (no hay archivos). Todo está
 * afinado en re mayor pentatónica, con campanitas suaves, un compresor para que
 * nada pinche y un eco corto como dentro del casco. El contexto se crea con el
 * primer toque, como piden los navegadores.
 */
import type { Face, Tier } from "~/domain/game/rules";

let ac: AudioContext | null = null;
let out: GainNode | null = null;
let wet: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}
function ctx() {
  if (!enabled || typeof window === "undefined") return null;
  try {
    if (!ac) {
      ac = new AudioContext();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      const tone = ac.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 9000;
      out = ac.createGain();
      out.gain.value = 0.6;
      out.connect(tone).connect(comp).connect(ac.destination);
      /* eco corto, como dentro del casco */
      const len = Math.floor(ac.sampleRate * 1.1),
        ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++)
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      const verb = ac.createConvolver();
      verb.buffer = ir;
      wet = ac.createGain();
      wet.gain.value = 0.22;
      wet.connect(verb).connect(tone);
    }
    if (ac.state === "suspended") void ac.resume();
  } catch {
    return null;
  }
  return ac;
}

type Opts = {
  type?: OscillatorType;
  vol?: number;
  when?: number;
  to?: number;
  atk?: number;
  verb?: number;
};
type NOpts = {
  vol?: number;
  freq?: number;
  type?: BiquadFilterType;
  when?: number;
  to?: number;
  q?: number;
  atk?: number;
  verb?: number;
};
function env(g: GainNode, t: number, vol: number, dur: number, atk = 0.005) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function send(a: AudioContext, node: AudioNode, verb: number) {
  node.connect(out!);
  if (verb && wet) {
    const s = a.createGain();
    s.gain.value = verb;
    node.connect(s).connect(wet);
  }
}
function tone(
  freq: number,
  dur: number,
  { type = "sine", vol = 0.15, when = 0, to, atk, verb = 0.5 }: Opts = {},
) {
  const a = ctx();
  if (!a || !out) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(),
    g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, vol, dur, atk);
  o.connect(g);
  send(a, g, verb);
  o.start(t);
  o.stop(t + dur + 0.05);
}
/* campanita: fundamental + parcial inarmónico que se apaga antes */
function bell(freq: number, dur = 0.6, vol = 0.12, when = 0) {
  tone(freq, dur, { vol, when, verb: 0.8 });
  tone(freq * 2.76, dur * 0.35, { vol: vol * 0.35, when, verb: 0.8 });
  tone(freq * 5.4, dur * 0.12, { vol: vol * 0.12, when, verb: 0.6 });
}
function noise(
  dur: number,
  {
    vol = 0.15,
    freq = 800,
    type = "lowpass",
    when = 0,
    to,
    q = 0.8,
    atk,
    verb = 0.2,
  }: NOpts = {},
) {
  const a = ctx();
  if (!a || !out) return;
  const t = a.currentTime + when;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(),
    f = a.createBiquadFilter(),
    g = a.createGain();
  s.buffer = noiseBuf;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, vol, dur, atk);
  s.connect(f).connect(g);
  send(a, g, verb);
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.05);
}
const D = [
  293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740, 880, 987.8, 1174.7, 1318.5,
  1480,
];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ARP: Record<Exclude<Tier, "malo">, number[]> = {
  comun: [5],
  raro: [5, 8],
  epico: [5, 7, 10],
  legendario: [5, 7, 9, 10, 12],
};
export const sfx = {
  /* el dado rueda en la bandeja: golpecitos de madera que se espacian y un asiento final */
  roll() {
    let t = 0,
      gap = 0.05;
    for (let i = 0; i < 9; i++) {
      const v = 0.16 * (1 - i / 12);
      noise(0.04, {
        vol: v,
        freq: rnd(1800, 2600),
        type: "bandpass",
        q: 2.5,
        when: t,
        verb: 0.15,
      });
      tone(rnd(520, 700), 0.05, { vol: v * 0.5, when: t, to: 380, verb: 0.1 });
      t += gap;
      gap *= 1.2;
    }
    tone(180, 0.12, { vol: 0.18, when: t, to: 120, verb: 0.2 });
    noise(0.06, { vol: 0.1, freq: 900, type: "bandpass", when: t });
  },
  /* niebla: latido que se acelera + nota que sube por debajo */
  heart() {
    let t = 0,
      gap = 0.62;
    for (let i = 0; i < 6; i++) {
      tone(64, 0.18, { vol: 0.42, when: t, to: 42, verb: 0.3 });
      tone(58, 0.15, { vol: 0.28, when: t + 0.17, to: 38, verb: 0.3 });
      t += gap;
      gap *= 0.82;
    }
    tone(146.8, 2.3, {
      type: "triangle",
      vol: 0.04,
      to: 293.7,
      atk: 1.2,
      verb: 0.6,
    });
  },
  land(tier: Tier, face: Face) {
    if (face === "boom") return sfx.boom();
    if (face === "oops" || tier === "malo") return sfx.oops();
    sfx.pulse(tier);
    ARP[tier].forEach((n, i) => bell(D[n]!, 0.7, 0.12, 0.05 + i * 0.08));
    if (tier === "legendario")
      for (let i = 0; i < 7; i++)
        bell(D[8 + (i % 5)]! * 2, 0.35, 0.03, 0.5 + i * 0.05);
    if (face === "photo") sfx.shutter(0.25);
  },
  /* polvo: ráfaga de arena que baja + golpe sordo, sin estridencia */
  boom() {
    noise(0.9, {
      vol: 0.32,
      freq: 2600,
      to: 160,
      q: 0.6,
      atk: 0.02,
      verb: 0.4,
    });
    noise(0.5, {
      vol: 0.12,
      freq: 5200,
      type: "highpass",
      to: 1800,
      atk: 0.04,
      when: 0.05,
    });
    tone(90, 0.5, { vol: 0.32, to: 40, verb: 0.2 });
    tone(D[1]! / 2, 0.6, {
      type: "triangle",
      vol: 0.05,
      when: 0.12,
      to: D[0]! / 2.4,
    });
  },
  /* resbalón: se pincha una burbuja y cae */
  oops() {
    noise(0.035, { vol: 0.22, freq: 3200, type: "bandpass", q: 3 });
    tone(820, 0.24, { vol: 0.16, to: 210, when: 0.02, verb: 0.4 });
    noise(0.25, { vol: 0.05, freq: 600, when: 0.05 });
    [0.2, 0.31].forEach((w) =>
      noise(0.07, { vol: 0.12, freq: 260, type: "lowpass", when: w }),
    );
  },
  pulse(tier: Exclude<Tier, "malo">) {
    if (tier === "comun") {
      tone(D[0]!, 0.6, { vol: 0.14, to: D[0]! * 0.92, verb: 0.7 });
      noise(0.35, { vol: 0.04, freq: 900, type: "bandpass", to: 400 });
    } else if (tier === "raro") {
      tone(D[3]!, 0.6, { vol: 0.14, to: D[3]! * 0.94, verb: 0.7 });
      tone(D[5]!, 0.7, { vol: 0.08, when: 0.16, verb: 0.8 });
      noise(0.45, { vol: 0.045, freq: 1600, type: "bandpass", to: 600 });
    } else if (tier === "epico") {
      tone(D[0]!, 0.9, { vol: 0.18, to: D[3]!, verb: 0.7 });
      tone(D[5]!, 0.9, { type: "triangle", vol: 0.06, when: 0.05, to: D[8]! });
      noise(0.7, { vol: 0.05, freq: 400, type: "bandpass", to: 3200 });
    } else {
      tone(55, 1.8, { vol: 0.45, to: 49, verb: 0.5 });
      tone(73.4, 1.6, { type: "triangle", vol: 0.12, verb: 0.6 });
      tone(110, 1.5, { vol: 0.09, when: 0.02, verb: 0.7 });
      tone(146.8, 1.3, { vol: 0.06, when: 0.04, verb: 0.8 });
      noise(0.6, { vol: 0.22, freq: 260, to: 60 });
      tone(55, 1.3, { vol: 0.28, when: 0.45, to: 50 });
    }
  },
  /* pisadas en grava: cada una distinta */
  step() {
    noise(rnd(0.09, 0.13), {
      vol: rnd(0.16, 0.22),
      freq: rnd(200, 300),
      q: 0.7,
      verb: 0.05,
    });
    noise(0.05, {
      vol: rnd(0.04, 0.07),
      freq: rnd(1500, 2400),
      type: "bandpass",
      q: 1.5,
      when: rnd(0.01, 0.03),
      verb: 0.05,
    });
  },
  /* a la mochila: cierre + dos campanitas que suben */
  bank() {
    noise(0.12, { vol: 0.08, freq: 1800, type: "bandpass", to: 4200, q: 2 });
    bell(D[7]!, 0.4, 0.12, 0.05);
    bell(D[10]!, 0.6, 0.12, 0.14);
  },
  shutter(when = 0) {
    noise(0.02, {
      vol: 0.22,
      freq: 4000,
      type: "bandpass",
      q: 1.5,
      when,
      verb: 0.1,
    });
    noise(0.03, {
      vol: 0.16,
      freq: 2400,
      type: "bandpass",
      q: 1.5,
      when: when + 0.07,
      verb: 0.1,
    });
  },
  /* foto nueva: obturador + la carta se da vuelta con brillo */
  flip() {
    sfx.shutter();
    noise(0.4, {
      vol: 0.12,
      freq: 500,
      type: "bandpass",
      to: 4200,
      when: 0.12,
    });
    [8, 9, 10, 12].forEach((n, i) => bell(D[n]!, 0.5, 0.05, 0.4 + i * 0.06));
  },
  /* refugio: burbujas que suben */
  refill() {
    for (let i = 0; i < 6; i++)
      tone(rnd(300, 380) + i * 70, 0.12, {
        vol: 0.1,
        when: i * 0.07 + rnd(0, 0.02),
        to: 700 + i * 110,
        verb: 0.5,
      });
    bell(D[8]!, 0.8, 0.06, 0.45);
  },
  shield() {
    bell(D[9]!, 0.9, 0.12);
    bell(D[12]!, 0.6, 0.05, 0.01);
    noise(0.25, { vol: 0.12, freq: 6000, type: "highpass", to: 3000 });
    noise(0.5, { vol: 0.12, freq: 1800, to: 200, when: 0.05 });
  },
  move() {
    tone(D[8]!, 0.07, { vol: 0.06, verb: 0.3 });
    tone(D[10]!, 0.09, { vol: 0.05, when: 0.04, verb: 0.3 });
  },
  tap() {
    tone(D[9]!, 0.05, { vol: 0.05, verb: 0.2 });
  },
  lowO2() {
    [0, 0.22].forEach((w) =>
      tone(D[4]!, 0.14, { type: "triangle", vol: 0.07, when: w, verb: 0.4 }),
    );
  },
  upgrade() {
    noise(0.6, { vol: 0.07, freq: 300, type: "bandpass", to: 4000, q: 1.5 });
    [0, 3, 5, 8].forEach((n, i) => bell(D[n]! * 2, 0.6, 0.08, 0.1 + i * 0.07));
  },
  end(ok: boolean) {
    if (ok)
      [5, 7, 8, 10, 12].forEach((n, i) =>
        bell(D[n]!, i === 4 ? 1.4 : 0.6, 0.12, i * 0.11),
      );
    else
      [8, 6, 5, 3].forEach((n, i) =>
        tone(D[n]! / 2, 0.7, {
          type: "triangle",
          vol: 0.07,
          when: i * 0.2,
          verb: 0.8,
          atk: 0.03,
        }),
      );
  },
  on() {
    bell(D[8]!, 0.35, 0.08);
  },
};
