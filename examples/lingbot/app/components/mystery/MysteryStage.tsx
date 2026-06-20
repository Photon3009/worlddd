"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  useLingbot,
  useLingbotState,
  useLingbotImageAccepted,
  LingbotMainVideoView,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import { ACCENTS, MODEL_LABELS, type MysteryHost } from "../../lib/mystery";
import { SECURITY_CHIEF_FIRST_PERSON_ENTRY } from "../../prompts/security_chief/first_person_prompt";

// ── The live LingBot world for a dive ───────────────────────────────────
//
// Lives inside a <LingbotProvider> (rendered by app/mystery/page.tsx during
// the loop phase). It does two things:
//
//   1. Auto-starts the inhabited host's scene — the walkable station seen
//      through that character's eyes — using the exact start-flow the rest
//      of the example uses: uploadFile → setImage → wait image_accepted →
//      setPrompt → start.
//   2. Lets you walk that body around the space in real time: WASD moves the
//      character, arrow keys turn the heading. This is the LingBot model's
//      signature interactive-world capability — the same command stream the
//      classic <MovementControls> uses, baked into the stage so the dive is
//      playable the instant the world appears.
//
// Each dive is a fresh session (the page keys the provider on host+loop), so
// inhabiting a new crew member spins up that host's world cleanly.

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";
type LookH = "idle" | "left" | "right";
type LookV = "idle" | "up" | "down";

const MOVEMENT_KEYS: Record<string, Movement> = {
  w: "forward",
  s: "back",
  a: "strafe_left",
  d: "strafe_right",
};
const LOOK_H_KEYS: Record<string, LookH> = {
  arrowleft: "left",
  arrowright: "right",
};
const LOOK_V_KEYS: Record<string, LookV> = {
  arrowup: "up",
  arrowdown: "down",
};

export function MysteryStage({
  host,
  toast,
}: {
  host: MysteryHost;
  toast?: string | null;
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
  } = useLingbot();

  const [snapshot, setSnapshot] = useState<LingbotStateMessage | null>(null);
  const imageReadyRef = useRef<(() => void) | null>(null);
  const startedOnceRef = useRef(false);

  // Local press state, instant UI feedback (the snapshot lags a chunk).
  const [pressed, setPressed] = useState<{ m: Movement; h: LookH; v: LookV }>({
    m: "idle",
    h: "idle",
    v: "idle",
  });

  useLingbotState((m) => setSnapshot(m));
  useLingbotImageAccepted(() => {
    imageReadyRef.current?.();
    imageReadyRef.current = null;
  });

  useEffect(() => {
    if (status !== "ready") {
      setSnapshot(null);
      startedOnceRef.current = false;
      setPressed({ m: "idle", h: "idle", v: "idle" });
    }
  }, [status]);

  // Auto-start this host's world once the session is ready.
  // For Security Chief, use first-person prompt; for others, use third-person prompt.
  useEffect(() => {
    if (status !== "ready" || startedOnceRef.current) return;
    startedOnceRef.current = true;
    (async () => {
      try {
        const blob = await fetch(host.imageUrl).then((r) => r.blob());
        const ref = await uploadFile(blob, { name: `${host.id}.jpg` });
        const imageReady = new Promise<void>((resolve) => {
          imageReadyRef.current = resolve;
        });
        await setImage({ image: ref });
        await imageReady;
        // Use first-person prompt for Security Chief, third-person for all others
        const promptText = host.id === "security_chief"
          ? SECURITY_CHIEF_FIRST_PERSON_ENTRY
          : host.prompt;
        await setPrompt({ prompt: promptText });
        await start();
      } catch {
        startedOnceRef.current = false;
      }
    })();
  }, [status, host, uploadFile, setImage, setPrompt, start]);

  const live = status === "ready" && snapshot?.started === true;

  const sendMovement = useCallback(
    (m: Movement) => {
      if (!live) return;
      setPressed((p) => ({ ...p, m }));
      void setMovement({ movement: m });
    },
    [live, setMovement],
  );
  const sendLookH = useCallback(
    (h: LookH) => {
      if (!live) return;
      setPressed((p) => ({ ...p, h }));
      void setLookHorizontal({ look_horizontal: h });
    },
    [live, setLookHorizontal],
  );
  const sendLookV = useCallback(
    (v: LookV) => {
      if (!live) return;
      setPressed((p) => ({ ...p, v }));
      void setLookVertical({ look_vertical: v });
    },
    [live, setLookVertical],
  );

  // Global WASD + arrow handling, identical contract to <MovementControls>.
  useEffect(() => {
    if (!live) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      )
        return;
      const k = e.key.toLowerCase();
      if (MOVEMENT_KEYS[k]) {
        e.preventDefault();
        sendMovement(MOVEMENT_KEYS[k]);
      } else if (LOOK_H_KEYS[k]) {
        e.preventDefault();
        sendLookH(LOOK_H_KEYS[k]);
      } else if (LOOK_V_KEYS[k]) {
        e.preventDefault();
        sendLookV(LOOK_V_KEYS[k]);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (MOVEMENT_KEYS[k]) sendMovement("idle");
      else if (LOOK_H_KEYS[k]) sendLookH("idle");
      else if (LOOK_V_KEYS[k]) sendLookV("idle");
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [live, sendMovement, sendLookH, sendLookV]);

  const a = ACCENTS[host.accent];
  const statusLabel =
    status === "ready"
      ? live
        ? "● Live"
        : "Materializing the host…"
      : status === "waiting"
        ? "Waiting for GPU…"
        : status === "connecting"
          ? "Diving…"
          : "Neural link down";

  return (
    <section className="relative min-h-[280px] flex-1 overflow-hidden rounded-xl border border-zinc-800 bg-black">
      <LingbotMainVideoView className="h-full w-full" videoObjectFit="cover" />

      {/* Cinematic vignette to seat the HUD over any scene. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40" />

      {/* Host badge */}
      <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 backdrop-blur">
        <span className="text-base">{host.icon}</span>
        <span className={`text-xs font-semibold ${a.text}`}>{host.name}</span>
        <span className="rounded-full border border-zinc-700 bg-zinc-950/70 px-2 py-0.5 text-[9px] uppercase tracking-wider text-zinc-400">
          {MODEL_LABELS[host.model]}
        </span>
      </div>

      {/* Connection / generation status */}
      <div className="absolute right-4 top-4 rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur">
        {statusLabel}
      </div>

      {/* Discovery toast */}
      {toast && (
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 animate-pulse rounded-full border border-emerald-500/60 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-200 backdrop-blur">
          🔎 Clue perceived — {toast}
        </div>
      )}

      {/* Pre-live cover: keep the spawn note visible while the world boots. */}
      {!live && (
        <div className="absolute inset-0 grid place-items-center bg-black/50 px-6 text-center">
          <div className="max-w-md">
            <div className="text-2xl">{host.icon}</div>
            <p className="mt-3 text-[13px] leading-relaxed text-zinc-300">
              {host.spawnNote}
            </p>
            <p className="mt-4 text-[11px] uppercase tracking-wider text-zinc-500">
              {statusLabel}
            </p>
          </div>
        </div>
      )}

      {/* Live drive HUD */}
      {live && (
        <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-lg bg-black/60 px-3 py-2 font-mono text-xs text-zinc-200 backdrop-blur">
          <span className={pressed.m !== "idle" ? "text-active" : "text-zinc-500"}>
            {pressed.m === "forward"
              ? "▲ MOVING"
              : pressed.m === "back"
                ? "▼ BACK"
                : pressed.m === "strafe_left"
                  ? "◀ STRAFE"
                  : pressed.m === "strafe_right"
                    ? "STRAFE ▶"
                    : "● STILL"}
          </span>
          <span>
            turn {pressed.h === "left" ? "↰" : pressed.h === "right" ? "↱" : "—"}
          </span>
          <span>
            look {pressed.v === "up" ? "↑" : pressed.v === "down" ? "↓" : "—"}
          </span>
        </div>
      )}

      {live && (
        <div className="absolute bottom-4 right-4 rounded-md border border-zinc-700/60 bg-black/60 px-3 py-1.5 text-[11px] text-zinc-400 backdrop-blur">
          <b className="text-zinc-300">WASD</b> walk · <b className="text-zinc-300">↑↓←→</b> look
        </div>
      )}
    </section>
  );
}
