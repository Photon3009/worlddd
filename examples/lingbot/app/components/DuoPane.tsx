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

// One half of the Shivam2 split screen. Each <DuoPane> lives inside its OWN
// <LingbotProvider> (rendered by app/duo/page.tsx), so it owns a fully
// independent Lingbot session — its own connection, video, and steerable
// character. Two panes side-by-side = two characters, each driven by a
// different person, from the same starting scene.
//
// All INPUT and GAME logic lives on the host page now — the pane is a thin
// renderer: it auto-runs the image→prompt→start handshake, applies whatever
// movement the host dispatches on `inputBus` (already gated by game phase),
// and draws a score bar on top. This keeps scoring un-gameable: the host is
// the single source of truth for both players' movement and points.

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";

export function DuoPane({
  scene,
  inputBus,
  accent,
  label,
  score,
  opponentScore,
  leading,
}: {
  scene: Scene;
  /** Host dispatches {detail:{movement}} "move" events here. */
  inputBus: EventTarget;
  accent: string;
  label: string;
  score: number;
  opponentScore: number;
  leading: boolean;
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
