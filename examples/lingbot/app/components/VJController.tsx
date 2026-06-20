"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  useLingbot,
  useLingbotState,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import { vjLevel, VJ_LEVELS, VJ_MAX_LEVEL } from "../lib/vj-prompts";

// ─────────────────────────────────────────────────────────────────────────
// Lingbot VJ — a music-reactive visual instrument layered on top of the
// stock Lingbot example (Shivam mode).
//
// This is a LIVE-PHASE component, just like MovementControls and
// DynamicEvents: it only renders once a scene is generating
// (`snapshot.started`). Where MovementControls turns *your hands* into
// movement/look/rotation commands and DynamicEvents turns *your clicks*
// into prompt hot-swaps, VJController turns *the music* into both at once:
//
//   audio → WebAudio FFT → { bass, mid, treble, beat, energy } → SDK
//
//     • bass energy   → set_movement ("forward" when the low end drives)
//     • overall energy → set_rotation_speed_deg (louder ⇒ faster spin)
//     • each beat      → a set_look_horizontal "pulse" (sways the camera)
//     • song intensity → set_prompt up/down the VJ_LEVELS ladder
//
// It deliberately reuses two patterns from the example so it stays
// "native": the base-prompt capture trick from DynamicEvents (so the
// music-driven prompt swaps revert cleanly), and the typed-method +
// snapshot-clear-on-disconnect conventions from MovementControls.
//
// All audio analysis is browser-only (Web Audio API). Nothing about the
// audio leaves the page — only the derived command values cross the wire.
// ─────────────────────────────────────────────────────────────────────────

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";
type LookH = "idle" | "left" | "right";
type Source = "mic" | "file";

// fftSize 2048 → 1024 frequency bins → ~23 Hz per bin at 48 kHz, fine
// enough to isolate a bass band. smoothingTimeConstant kept moderate so
// the visualizer is smooth but beat onsets aren't smeared away.
const FFT_SIZE = 2048;
const SMOOTHING = 0.5;

// Speed mapping thresholds (against the slow energy EMA × sensitivity).
//   below STOP   → the music has effectively stopped ⇒ the player stops
//   above SUSTAIN→ loud enough to keep moving even without sharp beats
// Between the two, forward is driven by beats: each beat extends a
// "keep moving forward" deadline, so dense beats ⇒ continuous (fast),
// sparse beats ⇒ pulsed steps (slow).
const STOP = 0.06;
const SUSTAIN = 0.42;

// Average the byte-FFT magnitudes across a frequency band, normalised 0..1.
function bandEnergy(
  data: Uint8Array,
  sampleRate: number,
  loHz: number,
  hiHz: number,
): number {
  const binHz = sampleRate / FFT_SIZE;
  const lo = Math.max(0, Math.floor(loHz / binHz));
  const hi = Math.min(data.length - 1, Math.ceil(hiHz / binHz));
  let sum = 0;
  for (let i = lo; i <= hi; i++) sum += data[i];
  const n = Math.max(1, hi - lo + 1);
  return sum / n / 255;
}

export function VJController() {
  const {
    status,
    setMovement,
    setLookHorizontal,
    setRotationSpeedDeg,
    setPrompt,
  } = useLingbot();

  const [snapshot, setSnapshot] = useState<LingbotStateMessage | null>(null);
  const [source, setSource] = useState<Source>("mic");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // UI mirrors of the live analysis (updated ~10×/s, not every frame, to
  // keep React re-renders cheap). The canvas draws every frame off refs.
  const [meters, setMeters] = useState({ bass: 0, mid: 0, treble: 0 });
  const [level, setLevel] = useState(0);
  const [pace, setPace] = useState<"Stopped" | "Slow" | "Cruising" | "Fast">(
    "Stopped",
  );

  useLingbotState((m) => setSnapshot(m));

  // ── Refs: the analysis loop reads/writes these so it never goes stale
  //    against React state, and so we can tear everything down cleanly.
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const srcNodeRef = useRef<AudioNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const fileUrlRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const freqRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Smoothed bands + beat state.
  const bassEmaRef = useRef(0);
  const midEmaRef = useRef(0);
  const trebleEmaRef = useRef(0);
  const energyEmaRef = useRef(0); // slow EMA → drives the intensity ladder
  const bassHistRef = useRef<number[]>([]);
  const lastBeatRef = useRef(0);
  const beatCountRef = useRef(0);
  const beatFlashRef = useRef(0);

  // Throttle / change-detection so we don't spam the data channel.
  const lastMovementRef = useRef<Movement>("idle");
  const forwardUntilRef = useRef(0); // beats extend this "keep moving" deadline
  const lastRotSentRef = useRef(0);
  const lastRotValRef = useRef(-1);
  const lookIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLevelRef = useRef(0);
  const lastLevelChangeRef = useRef(0);
  const lastUiRef = useRef(0);

  // Live-readable mirrors of state the loop depends on.
  const runningRef = useRef(false);
  const startedRef = useRef(false);
  const sensitivityRef = useRef(1.2);
  const basePromptRef = useRef<string | null>(null);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);
  useEffect(() => {
    startedRef.current = status === "ready" && snapshot?.started === true;
  }, [status, snapshot?.started]);

  // ── Base-prompt capture (mirrors DynamicEvents). Capture the prompt the
  //    scene started with exactly once; never overwrite while running, or
  //    our own composed prompt would become the new "base". Drop it on
  //    reset / not-started so the next scene re-captures cleanly.
  useEffect(() => {
    if (!snapshot) return;
    if (!snapshot.started) {
      basePromptRef.current = null;
      lastLevelRef.current = 0;
      setLevel(0);
      return;
    }
    if (
      basePromptRef.current === null &&
      typeof snapshot.current_prompt === "string"
    ) {
      basePromptRef.current = snapshot.current_prompt;
    }
  }, [snapshot]);

  // Fire a composed prompt for a given ladder rung (rung 0 = bare base).
  const applyLevel = useCallback(
    (lvl: number) => {
      const base = basePromptRef.current;
      if (!base) return;
      const rung = vjLevel(lvl);
      void setPrompt({
        prompt: rung.level === 0 ? base : `${base} ${rung.text}`,
      });
    },
    [setPrompt],
  );

  // ── Teardown. Cancels the loop, returns every axis to neutral, reverts
  //    the prompt to the base scene, and releases the audio graph.
  const stop = useCallback(() => {
    setRunning(false);
    runningRef.current = false;

    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (lookIdleTimerRef.current) clearTimeout(lookIdleTimerRef.current);

    // Park the model in a neutral, calm state.
    if (startedRef.current) {
      void setMovement({ movement: "idle" });
      void setLookHorizontal({ look_horizontal: "idle" });
      void setRotationSpeedDeg({ rotation_speed_deg: 0 });
      if (basePromptRef.current && lastLevelRef.current !== 0) applyLevel(0);
    }
    lastMovementRef.current = "idle";
    lastLevelRef.current = 0;
    setLevel(0);

    // Release audio.
    try {
      srcNodeRef.current?.disconnect();
    } catch {}
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = "";
    }
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    fileUrlRef.current = null;
    void audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    analyserRef.current = null;
    srcNodeRef.current = null;
    setMeters({ bass: 0, mid: 0, treble: 0 });
  }, [setMovement, setLookHorizontal, setRotationSpeedDeg, applyLevel]);

  // Clear snapshot + tear down on disconnect (standard pattern).
  useEffect(() => {
    if (status !== "ready") {
      setSnapshot(null);
      basePromptRef.current = null;
      if (runningRef.current) stop();
    }
  }, [status, stop]);

  // Always tear down on unmount.
  useEffect(() => () => stop(), [stop]);

  // ── The analysis + drive loop. Runs every animation frame once audio is
  //    engaged. It ALWAYS updates the visualizer; it only sends SDK
  //    commands while `running` AND the scene is `started`.
  const loop = useCallback(() => {
    const analyser = analyserRef.current;
    const ctx = audioCtxRef.current;
    const freq = freqRef.current;
    if (!analyser || !ctx || !freq) return;

    analyser.getByteFrequencyData(freq);
    const sr = ctx.sampleRate;

    const bass = bandEnergy(freq, sr, 20, 150);
    const mid = bandEnergy(freq, sr, 150, 2000);
    const treble = bandEnergy(freq, sr, 2000, 8000);
    const energy = bass * 0.5 + mid * 0.3 + treble * 0.2;

    // EMAs (visual smoothing + a slower one for the intensity ladder).
    bassEmaRef.current = bassEmaRef.current * 0.6 + bass * 0.4;
    midEmaRef.current = midEmaRef.current * 0.6 + mid * 0.4;
    trebleEmaRef.current = trebleEmaRef.current * 0.6 + treble * 0.4;
    energyEmaRef.current = energyEmaRef.current * 0.92 + energy * 0.08;

    const now = performance.now();
    const sens = sensitivityRef.current;

    // ── Beat detection: instantaneous bass vs. its recent rolling mean.
    const hist = bassHistRef.current;
    hist.push(bass);
    if (hist.length > 43) hist.shift(); // ~0.7 s at 60 fps
    const avg = hist.reduce((a, b) => a + b, 0) / hist.length;
    const isBeat =
      bass > avg * (1.45 / Math.max(0.5, sens)) &&
      bass > 0.18 &&
      now - lastBeatRef.current > 220;
    if (isBeat) {
      lastBeatRef.current = now;
      beatCountRef.current += 1;
      beatFlashRef.current = now;
    }

    const drive = runningRef.current && startedRef.current;
    const e = energyEmaRef.current * sens; // slow loudness, 0..~1+
    if (drive) {
      // ── Speed = how continuously we hold "forward", synced to the music.
      //   • Each beat extends a "keep moving" deadline. The louder the
      //     moment, the longer the hold (240ms quiet → ~940ms loud), so
      //     dense/strong beats overlap into continuous forward (fast) while
      //     sparse soft beats produce short, plodding steps (slow).
      //   • Sustained loudness (e > SUSTAIN) keeps it moving even when the
      //     track has no sharp transients to detect as beats.
      //   • When the music drops below STOP, the player stops dead.
      if (isBeat) {
        const hold = 240 + Math.min(1, e) * 700;
        forwardUntilRef.current = Math.max(forwardUntilRef.current, now + hold);
      }
      const moving =
        e >= STOP && (e > SUSTAIN || now < forwardUntilRef.current);
      const wantMove: Movement = moving ? "forward" : "idle";
      if (wantMove !== lastMovementRef.current) {
        lastMovementRef.current = wantMove;
        void setMovement({ movement: wantMove });
      }

      // Rotation speed tracks overall loudness (0–30°/frame). Throttled.
      const wantRot = Math.max(0, Math.min(30, e * 38));
      if (now - lastRotSentRef.current > 160 && Math.abs(wantRot - lastRotValRef.current) > 1.5) {
        lastRotSentRef.current = now;
        lastRotValRef.current = wantRot;
        void setRotationSpeedDeg({ rotation_speed_deg: wantRot });
      }

      // Beat → a short look "pulse", alternating sides so the camera
      // sways with the rhythm, then back to idle (state-based axis).
      if (isBeat) {
        const dir: LookH = beatCountRef.current % 2 === 0 ? "left" : "right";
        void setLookHorizontal({ look_horizontal: dir });
        if (lookIdleTimerRef.current) clearTimeout(lookIdleTimerRef.current);
        lookIdleTimerRef.current = setTimeout(() => {
          void setLookHorizontal({ look_horizontal: "idle" });
        }, 150);
      }

      // Intensity ladder → prompt hot-swap. Bucket the slow energy EMA
      // into a rung, with hysteresis (min 1.4 s between changes) so the
      // prompt doesn't flap. Only fires when the rung actually changes.
      let lvl = 0;
      if (e > 0.55) lvl = 3;
      else if (e > 0.38) lvl = 2;
      else if (e > 0.18) lvl = 1;
      lvl = Math.min(VJ_MAX_LEVEL, lvl);
      if (lvl !== lastLevelRef.current && now - lastLevelChangeRef.current > 1400) {
        lastLevelRef.current = lvl;
        lastLevelChangeRef.current = now;
        setLevel(lvl);
        applyLevel(lvl);
      }
    }

    // ── Visualizer (always, even when not driving).
    drawViz(canvasRef.current, {
      bass: bassEmaRef.current,
      mid: midEmaRef.current,
      treble: trebleEmaRef.current,
      beat: now - beatFlashRef.current < 110,
    });

    // ~10 Hz UI mirror for the text meters (the canvas already animates
    // at full frame rate off the refs above — no React involved there).
    if (now - lastUiRef.current > 100) {
      lastUiRef.current = now;
      setMeters({
        bass: bassEmaRef.current,
        mid: midEmaRef.current,
        treble: trebleEmaRef.current,
      });
      // Pace readout mirrors the movement decision for the UI.
      const movingNow = lastMovementRef.current === "forward";
      setPace(
        e < STOP || !movingNow
          ? "Stopped"
          : e > SUSTAIN
            ? "Fast"
            : e > 0.2
              ? "Cruising"
              : "Slow",
      );
    }

    rafRef.current = requestAnimationFrame(loop);
  }, [setMovement, setLookHorizontal, setRotationSpeedDeg, applyLevel]);

  // ── Engage an audio source and start the loop. Triggered by a user
  //    gesture (button / file pick) so AudioContext + mic are allowed.
  const startMic = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = SMOOTHING;
      analyserRef.current = analyser;
      freqRef.current = new Uint8Array(analyser.frequencyBinCount);
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser); // mic NOT routed to output (avoids feedback)
      srcNodeRef.current = src;
      setRunning(true);
      runningRef.current = true;
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Microphone access was denied.",
      );
    }
  }, [loop]);

  const startFile = useCallback(
    async (file: File) => {
      setError(null);
      try {
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = FFT_SIZE;
        analyser.smoothingTimeConstant = SMOOTHING;
        analyserRef.current = analyser;
        freqRef.current = new Uint8Array(analyser.frequencyBinCount);

        const url = URL.createObjectURL(file);
        fileUrlRef.current = url;
        const el = new Audio(url);
        el.crossOrigin = "anonymous";
        el.loop = true;
        audioElRef.current = el;
        const src = ctx.createMediaElementSource(el);
        src.connect(analyser);
        analyser.connect(ctx.destination); // play the track out loud
        srcNodeRef.current = src;
        await el.play();
        setRunning(true);
        runningRef.current = true;
        rafRef.current = requestAnimationFrame(loop);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not play that file.");
      }
    },
    [loop],
  );

  if (status !== "ready" || !snapshot?.started) return null;

  return (
    <div className="rounded-lg border border-brand/40 bg-zinc-900/40 p-3">
      <div className="flex items-center justify-between">
        <label className="text-[10px] uppercase tracking-wider text-brand">
          ✦ Shivam VJ · music-reactive
        </label>
        {running && (
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                pace === "Stopped"
                  ? "bg-zinc-800 text-zinc-400"
                  : "bg-brand/20 text-brand"
              }`}
            >
              {pace}
            </span>
            <span className="rounded-full bg-active/20 px-2 py-0.5 text-[10px] font-medium text-active">
              ● live
            </span>
          </div>
        )}
      </div>

      <p className="mt-1 text-[11px] leading-snug text-zinc-500">
        The world moves <em>with</em> the music — it steps forward on the beat:
        fast when the track is loud, slow and plodding when it&apos;s mellow,
        and stopped when the music stops. Every beat sways the camera and the
        energy climbs the Still→Drop prompt ladder. Hands-free.
      </p>

      {/* Visualizer */}
      <canvas
        ref={canvasRef}
        width={300}
        height={56}
        className="mt-3 h-14 w-full rounded-md border border-zinc-800 bg-zinc-950"
      />

      {/* Source + transport */}
      {!running ? (
        <>
          <div className="mt-3 flex gap-1.5">
            <button
              onClick={() => setSource("mic")}
              className={`flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                source === "mic"
                  ? "border-brand bg-brand text-brand-fg"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-brand"
              }`}
            >
              🎤 Microphone
            </button>
            <button
              onClick={() => setSource("file")}
              className={`flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                source === "file"
                  ? "border-brand bg-brand text-brand-fg"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-brand"
              }`}
            >
              🎵 Audio file
            </button>
          </div>

          {source === "mic" ? (
            <button
              onClick={startMic}
              className="mt-2 w-full rounded-md border border-brand bg-brand px-3 py-2 text-sm font-semibold text-brand-fg transition-opacity hover:opacity-90"
            >
              Start VJ from mic
            </button>
          ) : (
            <label className="mt-2 block w-full cursor-pointer rounded-md border border-brand bg-brand px-3 py-2 text-center text-sm font-semibold text-brand-fg transition-opacity hover:opacity-90">
              Pick a track &amp; start VJ
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void startFile(f);
                }}
              />
            </label>
          )}
        </>
      ) : (
        <button
          onClick={stop}
          className="mt-3 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-brand hover:text-brand"
        >
          Stop VJ
        </button>
      )}

      {error && (
        <p className="mt-2 text-[11px] leading-snug text-red-400">{error}</p>
      )}

      {/* Sensitivity */}
      <label className="mt-3 block text-[10px] uppercase tracking-wider text-zinc-500">
        Sensitivity
      </label>
      <input
        type="range"
        min={0.6}
        max={2.2}
        step={0.05}
        defaultValue={1.2}
        onChange={(e) => (sensitivityRef.current = Number(e.target.value))}
        className="mt-1 w-full accent-[color:var(--reactor-color-light-gold)]"
      />

      {/* Level ladder readout */}
      <div className="mt-3 flex gap-1">
        {VJ_LEVELS.map((l) => (
          <div
            key={l.level}
            className={`flex-1 rounded-sm border px-1 py-1 text-center text-[10px] font-medium transition-colors ${
              running && level === l.level
                ? "border-brand bg-brand text-brand-fg"
                : "border-zinc-800 bg-zinc-950 text-zinc-500"
            }`}
          >
            {l.label}
          </div>
        ))}
      </div>

      {/* Text meters (debug-ish, but nice for the demo) */}
      <div className="mt-2 grid grid-cols-3 gap-1 font-mono text-[10px] text-zinc-500">
        <span>BASS {(meters.bass * 100).toFixed(0)}</span>
        <span>MID {(meters.mid * 100).toFixed(0)}</span>
        <span>TREB {(meters.treble * 100).toFixed(0)}</span>
      </div>
    </div>
  );
}

// Tiny three-band visualizer drawn straight onto a canvas every frame.
function drawViz(
  canvas: HTMLCanvasElement | null,
  v: { bass: number; mid: number; treble: number; beat: boolean },
) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);

  if (v.beat) {
    ctx.fillStyle = "rgba(245, 222, 140, 0.18)";
    ctx.fillRect(0, 0, w, h);
  }

  const bands = [v.bass, v.mid, v.treble];
  const gap = 6;
  const bw = (w - gap * (bands.length + 1)) / bands.length;
  bands.forEach((val, i) => {
    const bh = Math.max(2, Math.min(1, val) * (h - 8));
    const x = gap + i * (bw + gap);
    const y = h - bh - 4;
    ctx.fillStyle = i === 0 ? "#f5de8c" : i === 1 ? "#c9b86a" : "#8f8246";
    ctx.fillRect(x, y, bw, bh);
  });
}
