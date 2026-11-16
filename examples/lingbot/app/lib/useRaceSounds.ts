"use client";

import { useCallback, useMemo, useRef } from "react";

// Procedural sound effects for the race — no audio files, just short Web Audio
// oscillator blips. The AudioContext is created lazily on the first call, which
// happens from a user gesture (pressing "Start race"), satisfying browser
// autoplay policies. Mirrors the synth-not-samples approach of FlightAudio.

type Blip = {
  type?: OscillatorType;
  dur?: number;
  gain?: number;
  step?: number;
};

export function useRaceSounds() {
  const ctxRef = useRef<AudioContext | null>(null);

  const ctx = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    }
    const c = ctxRef.current;
    if (c && c.state === "suspended") void c.resume();
    return c;
  }, []);

  // Play a sequence of notes back-to-back.
  const blip = useCallback(
    (freqs: number[], opts: Blip = {}) => {
      const c = ctx();
      if (!c) return;
      const { type = "sine", dur = 0.12, gain = 0.12, step = 0.07 } = opts;
      freqs.forEach((f, i) => {
        const t = c.currentTime + i * step;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g).connect(c.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    },
    [ctx],
  );

  // Stable object identity so effects that depend on it don't re-run (and
  // tear down their intervals) on every render.
  return useMemo(
    () => ({
      /** Prime the AudioContext from a user gesture. */
      unlock: () => {
        ctx();
      },
      grab: () => blip([660, 990], { type: "triangle" }),
      bonus: () => blip([784, 1047, 1319], { type: "triangle", step: 0.06 }),
      shield: () => blip([523, 784], { type: "sine", dur: 0.18 }),
      hazard: () =>
        blip([196, 147, 110], { type: "sawtooth", dur: 0.18, gain: 0.16, step: 0.08 }),
      tick: () => blip([880], { type: "square", dur: 0.06, gain: 0.08 }),
      go: () => blip([1047], { type: "square", dur: 0.2, gain: 0.13 }),
      win: () => blip([523, 659, 784, 1047], { type: "triangle", step: 0.12, dur: 0.2 }),
    }),
    [ctx, blip],
  );
}
