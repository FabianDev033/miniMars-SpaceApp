import { describe, expect, it } from "vitest";
import { PULSE_MS, pulseProgress } from "./pulse";

describe("pulseProgress", () => {
  it("no hay pulso si no se disparó", () => {
    expect(pulseProgress(undefined, 100)).toBe(-1);
    expect(pulseProgress({ start: -1, kind: "explore" }, 100)).toBe(-1);
  });

  it("avanza de 0 a 1 y después se apaga", () => {
    const pulse = { start: 1000, kind: "play" as const };
    expect(pulseProgress(pulse, 1000)).toBe(0);
    expect(pulseProgress(pulse, 1000 + PULSE_MS / 2)).toBeCloseTo(0.5);
    expect(pulseProgress(pulse, 1000 + PULSE_MS)).toBe(-1);
  });
});
