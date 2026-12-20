/**
 * Sonidos del juego, sintetizados con Web Audio (no hay archivos). El
 * contexto se crea con el primer toque, como piden los navegadores.
 */
import type { Face, Tier } from "~/domain/game/rules";

let ac: AudioContext | null = null;
let out: GainNode | null = null;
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
      out = ac.createGain();
      out.gain.value = 0.55;
      out.connect(ac.destination);
    }
    if (ac.state === "suspended") void ac.resume();
  } catch {
    return null;
  }
  return ac;
}

function env(g: GainNode, t: number, vol: number, dur: number) {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.18, when = 0, to?: number) {
  const a = ctx();
  if (!a || !out) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, vol, dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.2, freq = 800, type: BiquadFilterType = "lowpass", when = 0, to?: number) {
  const a = ctx();
  if (!a || !out) return;
  const t = a.currentTime + when;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  s.buffer = noiseBuf;
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, vol, dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

const NOTES = [523, 659, 784, 1047, 1319, 1568];
const CHIMES: Record<Exclude<Tier, "malo">, number> = { comun: 1, raro: 2, epico: 3, legendario: 5 };

export const sfx = {
  roll() {
    let t = 0;
    let gap = 0.045;
    for (let i = 0; i < 11; i++) {
      noise(0.035, 0.14, 2400 + Math.random() * 1500, "bandpass", t);
      tone(900 + Math.random() * 500, 0.02, "square", 0.025, t);
      t += gap;
      gap *= 1.17;
    }
  },
  /** Latido que se acelera: la tirada del dado tapado. */
  heart() {
    let t = 0;
    let gap = 0.62;
    for (let i = 0; i < 6; i++) {
      tone(62, 0.16, "sine", 0.4, t, 40);
      tone(58, 0.14, "sine", 0.3, t + 0.16, 38);
      t += gap;
      gap *= 0.82;
    }
    tone(196, 2.3, "sawtooth", 0.025, 0, 392);
  },
  land(tier: Tier, face: Face) {
    if (tier === "malo") {
      if (face === "boom") {
        noise(0.7, 0.4, 1400, "lowpass", 0, 90);
        tone(140, 0.55, "sawtooth", 0.1, 0, 45);
      } else {
        tone(520, 0.28, "triangle", 0.2, 0, 160);
        noise(0.15, 0.12, 500);
      }
      return;
    }
    sfx.pulse(tier);
    for (let i = 0; i < CHIMES[tier]; i++) tone(NOTES[i]!, 0.32, "triangle", 0.16, i * 0.075);
    if (tier === "legendario") for (let i = 0; i < 6; i++) tone(2093 + i * 260, 0.2, "sine", 0.05, 0.3 + i * 0.05);
    if (tier === "epico") tone(NOTES[4]!, 0.5, "sine", 0.07, 0.24);
  },
  /** Pulso del escáner que sale del suelo: uno distinto por calidad; el legendario es un golpe grave y sostenido. */
  pulse(tier: Exclude<Tier, "malo">) {
    if (tier === "comun") {
      tone(330, 0.5, "sine", 0.16, 0, 300);
      noise(0.3, 0.05, 900, "bandpass", 0, 400);
    } else if (tier === "raro") {
      tone(440, 0.55, "sine", 0.16, 0, 410);
      tone(660, 0.6, "sine", 0.09, 0.18, 620);
      noise(0.4, 0.05, 1600, "bandpass", 0, 600);
    } else if (tier === "epico") {
      tone(220, 0.8, "sine", 0.2, 0, 440);
      tone(330, 0.8, "triangle", 0.08, 0.05, 660);
      tone(880, 0.7, "sine", 0.06, 0.25, 990);
      noise(0.6, 0.06, 400, "bandpass", 0, 3200);
    } else {
      tone(55, 1.6, "sine", 0.45, 0, 48);
      tone(110, 1.4, "triangle", 0.14, 0);
      tone(165, 1.4, "sine", 0.1, 0.02);
      tone(220, 1.2, "sine", 0.07, 0.04);
      noise(0.5, 0.22, 260, "lowpass", 0, 60);
      tone(55, 1.2, "sine", 0.3, 0.45, 50);
    }
  },
  step() {
    noise(0.12, 0.22, 240, "lowpass");
    noise(0.05, 0.05, 1800, "bandpass", 0.02);
  },
  bank() {
    tone(988, 0.14, "triangle", 0.16);
    tone(1319, 0.3, "triangle", 0.16, 0.09);
  },
  flip() {
    noise(0.4, 0.16, 500, "bandpass", 0, 4200);
    for (let i = 0; i < 4; i++) tone(1568 + i * 330, 0.25, "sine", 0.06, 0.3 + i * 0.06);
  },
  refill() {
    for (let i = 0; i < 4; i++) tone(260 + i * 60, 0.16, "sine", 0.14, i * 0.09, 620 + i * 90);
  },
  move() {
    tone(740, 0.06, "triangle", 0.07);
  },
  end(ok: boolean) {
    (ok ? [523, 659, 784, 1047] : [392, 349, 311, 262]).forEach((f, i) =>
      tone(f, ok ? 0.35 : 0.45, ok ? "triangle" : "sawtooth", ok ? 0.15 : 0.07, i * (ok ? 0.1 : 0.18)),
    );
  },
  on() {
    tone(880, 0.1, "triangle", 0.1);
  },
};
