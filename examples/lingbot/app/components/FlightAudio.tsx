"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TiltInput } from "./FlyStage";

// Procedural flight audio for Tilt-to-Fly. Lingbot's output is video-only, so
// we synthesize the soundtrack in the browser (Web Audio API, zero assets)
// and modulate it from the SAME tilt commands the FlyStage applies — so the
// sound tracks the flying perfectly:
//
//   wind   = filtered white noise; louder with speed + turn, brighter on
//            climb / darker on dive
//   rumble = low sawtooth through a lowpass, pulsed by a ~2 Hz LFO → wingbeats
//   air    = high-passed noise whoosh that rises as you bank harder
//
// AudioContext needs a user gesture to start, hence the toggle button.

export function FlightAudio({ inputBus }: { inputBus: EventTarget }) {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const windFilterRef = useRef<BiquadFilterNode | null>(null);
  const airGainRef = useRef<GainNode | null>(null);
  const rumbleGainRef = useRef<GainNode | null>(null);

  const enable = useCallback(() => {
    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const t0 = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.setTargetAtTime(0.9, t0, 0.5);

    // Shared 2s white-noise buffer.
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Wind — bandpassed noise.
    const wind = ctx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 650;
    windFilter.Q.value = 0.7;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.03;
    wind.connect(windFilter).connect(windGain).connect(master);
    wind.start();
    windGainRef.current = windGain;
    windFilterRef.current = windFilter;

    // Air whoosh — high-passed noise, driven by turn intensity.
    const air = ctx.createBufferSource();
    air.buffer = buf;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = "highpass";
    airFilter.frequency.value = 1800;
    const airGain = ctx.createGain();
    airGain.gain.value = 0;
    air.connect(airFilter).connect(airGain).connect(master);
    air.start();
    airGainRef.current = airGain;

    // Rumble — low saw → lowpass, pulsed by an LFO for wingbeats.
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 55;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 140;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.05;
    osc.connect(lp).connect(rumbleGain).connect(master);
    osc.start();
    rumbleGainRef.current = rumbleGain;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 1.9; // wingbeat rate
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain);
    lfoGain.connect(rumbleGain.gain);
    lfo.start();

    setOn(true);
  }, []);

  const disable = useCallback(() => {
    void ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    setOn(false);
  }, []);

  useEffect(
    () => () => {
      void ctxRef.current?.close().catch(() => {});
    },
    [],
  );

  // Modulate the synth from relayed flight state.
  useEffect(() => {
    const onTilt = (e: Event) => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      const d = (e as CustomEvent).detail as TiltInput;
      const t = ctx.currentTime;
      const flying = d.move === "forward";
      const turn = Math.max(0, Math.min(30, d.rot ?? 0)) / 30;

      windGainRef.current?.gain.setTargetAtTime(
        flying ? 0.1 + turn * 0.18 : 0.02,
        t,
        0.15,
      );
      windFilterRef.current?.frequency.setTargetAtTime(
        d.lookV === "up" ? 1100 : d.lookV === "down" ? 350 : 650,
        t,
        0.2,
      );
      airGainRef.current?.gain.setTargetAtTime(flying ? turn * 0.12 : 0, t, 0.12);
      rumbleGainRef.current?.gain.setTargetAtTime(flying ? 0.1 : 0.04, t, 0.2);
    };
    inputBus.addEventListener("tilt", onTilt);
    return () => inputBus.removeEventListener("tilt", onTilt);
  }, [inputBus]);

  return (
    <button
      onClick={on ? disable : enable}
      className={`w-full rounded-md border px-3 py-2 text-sm font-semibold transition-colors ${
        on
          ? "border-brand bg-brand text-brand-fg"
          : "border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-brand hover:text-brand"
      }`}
    >
      {on ? "🔊 Flight sound on" : "🔈 Enable flight sound"}
    </button>
  );
}
