"use client";

import { useEffect, useRef, useState } from "react";
import {
  useLingbot,
  useLingbotState,
  useLingbotImageAccepted,
  LingbotMainVideoView,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import type { Scene } from "../lib/scenes";

// The big-screen stage for "Tilt-to-Fly". Lives inside a <LingbotProvider>
// (rendered by app/fly/page.tsx): it owns one session, auto-starts the scene,
// and applies whatever flight commands the host dispatches on `inputBus` —
// which are derived from a phone's gyroscope on /tilt and relayed in.
//
//   phone gyroscope → /tilt → relay → /fly host → inputBus → here → SDK
//
// All four realtime axes are driven: movement (auto-forward while flying),
// look-horizontal (bank/turn), look-vertical (climb/dive), and rotation
// speed (sharper turns the harder you bank). Change-detection keeps the data
// channel quiet — the model only reads at chunk boundaries anyway.

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";
type LookH = "idle" | "left" | "right";
type LookV = "idle" | "up" | "down";

export interface TiltInput {
  move?: Movement;
  lookH?: LookH;
  lookV?: LookV;
  rot?: number;
  fire?: boolean;
}

// Appended to the active scene prompt when the pilot taps "Breathe fire".
// Subject-specific (the dragon) on purpose — fire from the mouth is the whole
// point. Held for FIRE_MS, then the base prompt is restored so the scene
// settles back to normal flight.
const FIRE_BREATH =
  "A roaring torrent of orange-white fire erupts forward from the dragon's gaping jaws, billowing flame and a storm of sparks streaming back along its neck, the blast washing the whole scene in flickering amber light.";
const FIRE_MS = 2800;

export function FlyStage({
  scene,
  inputBus,
}: {
  scene: Scene;
  inputBus: EventTarget;
}) {
  const {
    status,
    uploadFile,
    setImage,
    setPrompt,
    start,
    setMovement,
    setLookHorizontal,
    setLookVertical,
    setRotationSpeedDeg,
  } = useLingbot();

  const [snapshot, setSnapshot] = useState<LingbotStateMessage | null>(null);
  const imageReadyRef = useRef<(() => void) | null>(null);
  const startedOnceRef = useRef(false);

  const lastMove = useRef<Movement>("idle");
  const lastH = useRef<LookH>("idle");
  const lastV = useRef<LookV>("idle");
  const lastRot = useRef(-1);
  const lastRotSent = useRef(0);
  const fireTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [firing, setFiring] = useState(false);
  const [hud, setHud] = useState({ h: "idle", v: "idle", rot: 0, flying: false });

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

  // Auto-start the scene once the session is ready.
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
        startedOnceRef.current = false;
      }
    })();
  }, [status, scene, uploadFile, setImage, setPrompt, start]);

  // Apply relayed flight commands.
  useEffect(() => {
    const onTilt = (e: Event) => {
      if (status !== "ready") return;
      const d = (e as CustomEvent).detail as TiltInput;
      const now = performance.now();

      // One-shot fire breath: append the fire sentence, then revert to the
      // base scene prompt after FIRE_MS. Re-tapping just extends the burst.
      if (d.fire) {
        void setPrompt({ prompt: `${scene.prompt} ${FIRE_BREATH}` });
        setFiring(true);
        if (fireTimer.current) clearTimeout(fireTimer.current);
        fireTimer.current = setTimeout(() => {
          void setPrompt({ prompt: scene.prompt });
          setFiring(false);
          fireTimer.current = null;
        }, FIRE_MS);
        return;
      }

      if (d.move && d.move !== lastMove.current) {
        lastMove.current = d.move;
        void setMovement({ movement: d.move });
      }
      if (d.lookH && d.lookH !== lastH.current) {
        lastH.current = d.lookH;
        void setLookHorizontal({ look_horizontal: d.lookH });
      }
      if (d.lookV && d.lookV !== lastV.current) {
        lastV.current = d.lookV;
        void setLookVertical({ look_vertical: d.lookV });
      }
      if (typeof d.rot === "number") {
        const r = Math.max(0, Math.min(30, d.rot));
        if (Math.abs(r - lastRot.current) > 1.5 && now - lastRotSent.current > 150) {
          lastRot.current = r;
          lastRotSent.current = now;
          void setRotationSpeedDeg({ rotation_speed_deg: r });
        }
      }
      setHud({
        h: lastH.current,
        v: lastV.current,
        rot: lastRot.current < 0 ? 0 : lastRot.current,
        flying: lastMove.current === "forward",
      });
    };
    inputBus.addEventListener("tilt", onTilt);
    return () => {
      inputBus.removeEventListener("tilt", onTilt);
      if (fireTimer.current) clearTimeout(fireTimer.current);
    };
  }, [
    inputBus,
    status,
    scene,
    setPrompt,
    setMovement,
    setLookHorizontal,
    setLookVertical,
    setRotationSpeedDeg,
  ]);

  const live = status === "ready" && snapshot?.started === true;
  const statusLabel =
    status === "ready"
      ? live
        ? "Live"
        : "Starting flight…"
      : status === "waiting"
        ? "Waiting for GPU…"
        : status === "connecting"
          ? "Connecting…"
          : "Disconnected";

  return (
    <div className="relative h-full min-h-[50vh] w-full overflow-hidden rounded-lg border border-zinc-800 bg-black lg:min-h-0">
      <LingbotMainVideoView className="h-full w-full" videoObjectFit="cover" />

      <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-zinc-200">
        {statusLabel}
      </div>

      {/* Flight HUD */}
      {live && (
        <div className="absolute bottom-3 left-3 flex items-center gap-3 rounded-lg bg-black/60 px-3 py-2 font-mono text-xs text-zinc-200">
          <span className={hud.flying ? "text-active" : "text-zinc-500"}>
            {hud.flying ? "✈ FLYING" : "● HOVER"}
          </span>
          <span>turn {hud.h === "left" ? "↰" : hud.h === "right" ? "↱" : "—"}</span>
          <span>
            pitch {hud.v === "up" ? "↑" : hud.v === "down" ? "↓" : "—"}
          </span>
          <span>spin {hud.rot.toFixed(0)}°</span>
          {firing && (
            <span className="animate-pulse font-semibold text-orange-400">
              🔥 BREATHING FIRE
            </span>
          )}
        </div>
      )}

      {!live && (
        <div className="absolute inset-0 grid place-items-center bg-black/40 text-sm text-zinc-400">
          {statusLabel}
        </div>
      )}
    </div>
  );
}
