"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  useLingbot,
  useLingbotState,
  useLingbotImageAccepted,
  LingbotMainVideoView,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import type { Scene } from "../lib/scenes";
import { STORM_PROMPT, type RaceFX } from "../lib/race";

// One half of the Shivam2 split screen. Each <DuoPane> lives inside its OWN
// <LingbotProvider> (rendered by app/duo/page.tsx), so it owns a fully
// independent Lingbot session — its own connection, video, and steerable
// character. Two panes side-by-side = two characters, each driven by a
// different person, from the same starting scene.
//
// All INPUT and GAME logic lives on the host page — the pane is a thin
// renderer: it auto-runs the image→prompt→start handshake, applies whatever
// movement the host dispatches on `inputBus` (already gated by game phase),
// draws the score bar + the pickup/effect HUD the host computes (`fx`), and
// hot-swaps the prompt to a stormy variant while a storm hazard is active.

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";

// Countdown-ring geometry for the floating pickup token.
const RING_R = 45;
const RING_C = 2 * Math.PI * RING_R;

export function DuoPane({
  scene,
  inputBus,
  accent,
  label,
  score,
  opponentScore,
  leading,
  fx,
  grabKey,
}: {
  scene: Scene;
  /** Host dispatches {detail:{movement}} "move" events here. */
  inputBus: EventTarget;
  accent: string;
  label: string;
  score: number;
  opponentScore: number;
  leading: boolean;
  /** Host-computed pickup + effect snapshot for this player. */
  fx: RaceFX;
  /** If set, this player grabs with a key (P1) — shown on the pickup. */
  grabKey?: string;
}) {
  const { status, uploadFile, setImage, setPrompt, start, setMovement } =
    useLingbot();
  const [snapshot, setSnapshot] = useState<LingbotStateMessage | null>(null);
  const imageReadyRef = useRef<(() => void) | null>(null);
  const startedOnceRef = useRef(false);
  const [move, setMove] = useState<Movement>("idle");

  useLingbotState((m) => setSnapshot(m));
  useLingbotImageAccepted(() => {
    imageReadyRef.current?.();
    imageReadyRef.current = null;
  });

  useEffect(() => {
    if (status !== "ready") {
      setSnapshot(null);
      startedOnceRef.current = false;
    }
  }, [status]);

  // Fire the scene exactly once when the session reaches ready. The provider
  // owns connection (autoConnect) — we only send commands here.
  useEffect(() => {
    if (status !== "ready" || startedOnceRef.current) return;
    startedOnceRef.current = true;
    (async () => {
      try {
        const blob = await fetch(scene.imageUrl).then((r) => r.blob());
        const ref = await uploadFile(blob, { name: `${scene.id}.jpg` });
        const imageReady = new Promise<void>((resolve) => {
          imageReadyRef.current = resolve;
        });
        await setImage({ image: ref });
        await imageReady;
        await setPrompt({ prompt: scene.prompt });
        await start();
      } catch {
        startedOnceRef.current = false; // allow a retry on next ready tick
      }
    })();
  }, [status, scene, uploadFile, setImage, setPrompt, start]);

  // Apply host-dispatched movement (already gated by game phase).
  const drive = useCallback(
    (m: Movement) => {
      if (status !== "ready") return;
      setMove(m);
      void setMovement({ movement: m });
    },
    [status, setMovement],
  );
  useEffect(() => {
    const onMove = (e: Event) => {
      const m = (e as CustomEvent).detail?.movement as Movement | undefined;
      if (m) drive(m);
    };
    inputBus.addEventListener("move", onMove);
    return () => inputBus.removeEventListener("move", onMove);
  }, [inputBus, drive]);

  // Storm hazard → hot-swap the prompt to a stormy variant, revert when it
  // lifts. Only acts on real transitions so we don't spam set_prompt.
  const stormActiveRef = useRef(false);
  useEffect(() => {
    if (status !== "ready" || !startedOnceRef.current) return;
    if (fx.storm && !stormActiveRef.current) {
      stormActiveRef.current = true;
      void setPrompt({ prompt: `${scene.prompt} ${STORM_PROMPT}` });
    } else if (!fx.storm && stormActiveRef.current) {
      stormActiveRef.current = false;
      void setPrompt({ prompt: scene.prompt });
    }
  }, [fx.storm, status, scene, setPrompt]);

  const live = status === "ready" && snapshot?.started === true;
  const statusLabel =
    status === "ready"
      ? live
        ? "Live"
        : "Starting scene…"
      : status === "waiting"
        ? "Waiting for GPU…"
        : status === "connecting"
          ? "Connecting…"
          : "Disconnected";

  const total = Math.max(1, score + opponentScore);
  const fill = Math.round((score / total) * 100);

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden rounded-lg border border-zinc-800 bg-black">
      {/* Score bar on top of the screen */}
      <div className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-950 px-3 py-2">
        <span
          className="flex h-7 items-center rounded-full px-3 text-xs font-semibold text-black"
          style={{ background: accent }}
        >
          {label}
          {leading && score > 0 ? " 👑" : ""}
        </span>
        <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full transition-[width] duration-150"
            style={{ width: `${fill}%`, background: accent }}
          />
        </div>
        <span
          className="min-w-[3ch] text-right font-mono text-lg font-bold tabular-nums"
          style={{ color: accent }}
        >
          {score}
        </span>
      </div>

      <div className="relative flex-1">
        <LingbotMainVideoView className="h-full w-full" videoObjectFit="cover" />

        <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-zinc-200">
          {statusLabel}
        </div>

        {/* Effect badges */}
        {live && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            {fx.multiplier > 1 && (
              <span className="rounded-md bg-amber-400/20 px-2 py-1 text-amber-300">
                🔥 ×{fx.multiplier.toFixed(2)}
              </span>
            )}
            {fx.boost && (
              <span className="rounded-md bg-yellow-400/20 px-2 py-1 text-yellow-200">
                ⚡ Boost
              </span>
            )}
            {fx.shield && (
              <span className="rounded-md bg-sky-400/20 px-2 py-1 text-sky-200">
                🛡️ Shield
              </span>
            )}
            {fx.frozen && (
              <span className="rounded-md bg-blue-500/30 px-2 py-1 text-blue-100">
                ❄️ Frozen
              </span>
            )}
          </div>
        )}

        {/* Floating pickup — read the icon, then grab (good) or leave (bad).
            A draining ring shows how long it stays grabbable. */}
        {live &&
          fx.pickup &&
          (() => {
            const p = fx.pickup;
            const color = p.hazard ? "#fb7185" : "#34d399";
            const urgent = p.frac < 0.3;
            return (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="race-pop flex flex-col items-center">
                  <div className="race-float relative h-28 w-28">
                    {/* Soft halo (invites a grab; pulses red when hazardous) */}
                    <span
                      className={`absolute inset-0 rounded-full ${
                        p.hazard ? "animate-pulse" : "animate-ping"
                      }`}
                      style={{ background: color, opacity: p.hazard ? 0.18 : 0.12 }}
                    />
                    {/* Countdown ring */}
                    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
                      <circle cx="50" cy="50" r={RING_R} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="7" />
                      <circle
                        cx="50"
                        cy="50"
                        r={RING_R}
                        fill="none"
                        stroke={color}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={RING_C}
                        strokeDashoffset={RING_C * (1 - p.frac)}
                        style={{ transition: "stroke-dashoffset 100ms linear" }}
                      />
                    </svg>
                    {/* Glassy disc + icon */}
                    <div
                      className={`absolute inset-[14px] grid place-items-center rounded-full border text-4xl backdrop-blur-md ${
                        urgent ? "animate-pulse" : ""
                      }`}
                      style={{
                        borderColor: color,
                        background:
                          "radial-gradient(circle at 50% 35%, rgba(255,255,255,0.14), rgba(0,0,0,0.55))",
                        boxShadow: `0 0 26px ${color}, inset 0 0 12px rgba(255,255,255,0.08)`,
                      }}
                    >
                      <span className="drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]">{p.icon}</span>
                    </div>
                  </div>
                  <span
                    className="mt-3 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-sm"
                    style={{
                      borderColor: `${color}66`,
                      color,
                      background: "rgba(0,0,0,0.55)",
                    }}
                  >
                    {p.hazard
                      ? "⚠ Don't grab"
                      : grabKey
                        ? `Press ${grabKey}`
                        : "Tap GRAB"}
                  </span>
                </div>
              </div>
            );
          })()}

        {/* Floating grab feedback (+15 / −15) */}
        {live && fx.flash && (
          <div className="pointer-events-none absolute inset-x-0 top-[28%] grid place-items-center">
            <span
              key={fx.flash.text}
              className={`race-flash rounded-full px-3 py-1 text-2xl font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                fx.flash.hazard
                  ? "bg-rose-500/25 text-rose-300"
                  : "bg-emerald-500/25 text-emerald-200"
              }`}
            >
              {fx.flash.text}
            </span>
          </div>
        )}

        {/* Frozen / storm tint */}
        {live && fx.frozen && (
          <div className="pointer-events-none absolute inset-0 bg-blue-500/10 ring-2 ring-inset ring-blue-400/40" />
        )}
        {live && fx.storm && (
          <div className="pointer-events-none absolute inset-0 bg-indigo-900/10 ring-2 ring-inset ring-indigo-400/40" />
        )}

        {live && (
          <div className="absolute bottom-3 left-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[10px] text-zinc-300">
            move: {move}
          </div>
        )}
        {!live && (
          <div className="absolute inset-0 grid place-items-center bg-black/40 text-sm text-zinc-400">
            {statusLabel}
          </div>
        )}
      </div>
    </div>
  );
}
