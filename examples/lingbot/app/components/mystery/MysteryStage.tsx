"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  useLingbot,
  useLingbotState,
  useLingbotImageAccepted,
  LingbotMainVideoView,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import {
  ACCENTS,
  MODEL_LABELS,
  type HostInteraction,
  type MysteryHost,
} from "../../lib/mystery";
import { Avatar } from "./Avatar";

// ── The live LingBot world for one SCENE of a dive ──────────────────────
//
// Lives inside a <LingbotProvider> (rendered by app/mystery/page.tsx). Each
// SCENE — the host's base world, or an interaction's reveal room — is its own
// fresh LingBot session: the parent keys the provider on the scene, so moving
// between them spins up a NEW instance rather than swapping prompt/image
// mid-stream (which made the model morph badly between rooms). This component
// just starts whatever `scene` it's handed and reports interactions up.
//
//   • base scene        → walk forward, then open a door  → onEnter(interaction)
//   • interaction scene → walk up to the person, then talk → dialogue → onClose
//                          (or "step back out"            → onExit)
//
// Movement: WASD walks, arrow keys turn the heading (LingBot's realtime input).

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

// How long a no-dialogue reveal plays before auto-returning to the base scene.
const REVEAL_MS = 8000;

// Pick a sensible English voice for spoken dialogue (or whatever's available).
function pickVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  const vs = synth.getVoices?.() ?? [];
  return (
    vs.find((v) => /en[-_]US/i.test(v.lang)) ??
    vs.find((v) => /^en/i.test(v.lang)) ??
    vs[0]
  );
}

// One line in the on-video chat thread (your lines, the NPC's, or a clue note).
type ChatEntry = {
  id: number;
  speaker: string;
  text: string;
  kind: "you" | "npc" | "note";
};

export interface StageScene {
  imageUrl: string;
  fallbackImageUrl: string;
  prompt: string;
}

export function MysteryStage({
  host,
  scene,
  mode,
  interaction,
  toast,
  onEnter,
  onExit,
  onClose,
}: {
  host: MysteryHost;
  /** What this fresh session should seed + generate. */
  scene: StageScene;
  /** "base" = host's world (door buttons); "interaction" = a reveal room. */
  mode: "base" | "interaction";
  /** The active interaction when mode === "interaction". */
  interaction: HostInteraction | null;
  toast?: string | null;
  /** Request a scene switch into an interaction (parent remounts a new session). */
  onEnter: (interaction: HostInteraction) => void;
  /** Return to the base scene (parent remounts a new session). */
  onExit: () => void;
  /** End the dive entirely (e.g. after a conversation concludes). */
  onClose?: () => void;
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
  const sectionRef = useRef<HTMLElement>(null);
  const talkKeepalive = useRef<number | null>(null);

  const [pressed, setPressed] = useState<{ m: Movement; h: LookH; v: LookV }>({
    m: "idle",
    h: "idle",
    v: "idle",
  });
  // Has the player walked forward yet? Gates the door (base) / the talk action
  // (interaction) so you must actually go to them.
  const [walked, setWalked] = useState(false);
  const [talked, setTalked] = useState(false);
  // The accumulating on-video chat thread (clue note + spoken dialogue).
  const [transcript, setTranscript] = useState<ChatEntry[]>([]);
  const chatIdRef = useRef(0);
  const pushChat = (e: Omit<ChatEntry, "id">) =>
    setTranscript((t) => [...t, { ...e, id: chatIdRef.current++ }]);
  const [showHints, setShowHints] = useState(false);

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

  // Warm the speech-synthesis voice list (empty until the browser loads it).
  useEffect(() => {
    const s = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!s) return;
    s.getVoices();
    const onVoices = () => s.getVoices();
    s.addEventListener?.("voiceschanged", onVoices);
    return () => s.removeEventListener?.("voiceschanged", onVoices);
  }, []);

  // Auto-start this scene's world once the session is ready.
  useEffect(() => {
    if (status !== "ready" || startedOnceRef.current) return;
    startedOnceRef.current = true;
    (async () => {
      try {
        let res = await fetch(scene.imageUrl);
        if (!res.ok) res = await fetch(scene.fallbackImageUrl);
        const blob = await res.blob();
        const ref = await uploadFile(blob, { name: "scene.jpg" });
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

  const live = status === "ready" && snapshot?.started === true;

  const sendMovement = useCallback(
    (m: Movement) => {
      if (!live) return;
      if (m === "forward") setWalked(true);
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

  // No-dialogue reveal scenes auto-return to the base scene after REVEAL_MS.
  useEffect(() => {
    if (mode !== "interaction" || !interaction || interaction.dialogue) return;
    if (!live) return;
    const t = window.setTimeout(onExit, REVEAL_MS);
    return () => clearTimeout(t);
  }, [mode, interaction, live, onExit]);

  // Play the spoken exchange (you + the NPC) as an accumulating chat, then end.
  const playDialogue = useCallback(
    (it: HostInteraction) => {
      const lines = it.dialogue;
      if (!lines || lines.length === 0) return;
      setTalked(true);
      sectionRef.current?.querySelector("video")?.pause();
      void setMovement({ movement: "idle" });
      setPressed({ m: "idle", h: "idle", v: "idle" });

      const synth =
        typeof window !== "undefined" ? window.speechSynthesis : null;
      try {
        synth?.cancel();
      } catch {
        /* ignore */
      }
      if (synth) {
        if (talkKeepalive.current) clearInterval(talkKeepalive.current);
        talkKeepalive.current = window.setInterval(() => {
          if (synth.paused) synth.resume();
        }, 3000);
      }

      const finish = () => {
        if (talkKeepalive.current) {
          clearInterval(talkKeepalive.current);
          talkKeepalive.current = null;
        }
        window.setTimeout(() => onClose?.(), 1600);
      };

      let i = 0;
      const next = () => {
        if (i >= lines.length) {
          finish();
          return;
        }
        const line = lines[i];
        pushChat({
          kind: line.self ? "you" : "npc",
          speaker: line.speaker,
          text: line.text,
        });
        i += 1;

        let advanced = false;
        const advance = () => {
          if (advanced) return;
          advanced = true;
          next();
        };
        const estMs = Math.max(2600, line.text.length * 85 + 1400);
        if (synth) {
          try {
            const u = new SpeechSynthesisUtterance(line.text);
            const v = pickVoice(synth);
            if (v) u.voice = v;
            u.lang = "en-US";
            u.volume = 1;
            u.pitch = line.self ? 1.1 : 0.6;
            u.rate = line.self ? 1.0 : 0.9;
            u.onend = () => window.setTimeout(advance, 500);
            u.onerror = () => window.setTimeout(advance, 300);
            synth.speak(u);
            if (synth.paused) synth.resume();
          } catch {
            /* fall through to the timer */
          }
        }
        window.setTimeout(advance, estMs);
      };
      window.setTimeout(next, 300);
    },
    [setMovement, onClose],
  );

  // Global WASD + arrow handling.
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

  // Stop speech + keepalive when this scene unmounts.
  useEffect(() => {
    return () => {
      if (talkKeepalive.current) clearInterval(talkKeepalive.current);
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const a = ACCENTS[host.accent];
  const statusLabel =
    status === "ready"
      ? live
        ? "● Live"
        : "Materializing the scene…"
      : status === "waiting"
        ? "Waiting for GPU…"
        : status === "connecting"
          ? "Diving…"
          : "Neural link down";

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[280px] flex-1 overflow-hidden rounded-xl border border-zinc-800 bg-black"
    >
      <LingbotMainVideoView className="h-full w-full" videoObjectFit="cover" />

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
      <div
        className={`absolute right-4 top-4 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur ${
          live
            ? "mys-pulse border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
            : "border-zinc-700 bg-black/60 text-zinc-200"
        }`}
      >
        {statusLabel}
      </div>

      {/* Discovery toast */}
      {toast && (
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 animate-pulse rounded-full border border-emerald-500/60 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-200 backdrop-blur">
          🔎 Clue perceived — {toast}
        </div>
      )}

      {/* Pre-live cover */}
      {!live && (
        <div className="absolute inset-0 grid place-items-center bg-black/50 px-6 text-center">
          <div className="max-w-md">
            <Avatar
              host={host}
              className={`mx-auto h-20 w-20 rounded-full ring-2 ${a.ring}`}
              emojiClass="text-4xl"
            />
            <p className="mt-2 text-sm font-semibold text-zinc-100">
              {host.crewName} · {host.shortName}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-zinc-300">
              {mode === "interaction"
                ? "Stepping through…"
                : host.spawnNote}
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

      {/* Hints toggle + control legend */}
      {live && (
        <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2">
          {showHints && (
            <div className="rounded-md border border-zinc-700/60 bg-black/60 px-3 py-1.5 text-[11px] text-zinc-400 backdrop-blur">
              <b className="text-zinc-300">WASD</b> walk ·{" "}
              <b className="text-zinc-300">↑↓←→</b> look
            </div>
          )}
          <button
            onClick={() => setShowHints((h) => !h)}
            className="pointer-events-auto rounded-full border border-zinc-700 bg-black/60 px-3 py-1 text-[11px] font-semibold text-zinc-300 backdrop-blur transition-colors hover:border-cyan-400 hover:text-cyan-300"
          >
            {showHints ? "✕ Hide hints" : "❔ Hints"}
          </button>
        </div>
      )}

      {/* On-video chat thread */}
      {live && transcript.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-28 flex justify-center px-4">
          <div className="flex max-h-52 w-full max-w-lg flex-col gap-1.5 overflow-y-auto">
            {transcript.map((e) =>
              e.kind === "note" ? (
                <div
                  key={e.id}
                  className="mx-auto rounded-full border border-zinc-600/50 bg-black/70 px-3 py-1 text-center text-[11px] text-zinc-300 backdrop-blur"
                >
                  🔎 {e.text}
                </div>
              ) : (
                <div
                  key={e.id}
                  className={`max-w-[82%] rounded-2xl border px-3 py-2 backdrop-blur ${
                    e.kind === "you"
                      ? "self-end rounded-br-sm border-rose-400/60 bg-rose-500/15 text-rose-50"
                      : "self-start rounded-bl-sm border-indigo-400/70 bg-indigo-500/25 text-indigo-50"
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wider opacity-70">
                    {e.speaker}
                  </div>
                  <div className="text-sm font-medium">{e.text}</div>
                </div>
              ),
            )}
          </div>
        </div>
      )}

      {/* Action affordances — walk to a door / talk / step out. */}
      {live && (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 flex flex-col items-center gap-2 px-4">
          {mode === "interaction" ? (
            <>
              {interaction?.dialogue &&
                (!walked ? (
                  showHints ? (
                    <div className="rounded-full border border-zinc-700/60 bg-black/60 px-4 py-2 text-center text-[12px] text-zinc-300 backdrop-blur">
                      🚶 Walk up to them (hold ▲ / tilt forward)…
                    </div>
                  ) : null
                ) : !talked ? (
                  <button
                    onClick={() => interaction && playDialogue(interaction)}
                    className="mys-pulse pointer-events-auto rounded-full border border-cyan-400/70 bg-cyan-500/20 px-5 py-2 text-sm font-semibold text-cyan-100 backdrop-blur transition-transform hover:scale-105 hover:bg-cyan-500/30"
                  >
                    💬 {interaction.talkLabel ?? "Talk"}
                  </button>
                ) : null)}
              <button
                onClick={onExit}
                className="pointer-events-auto rounded-full border border-zinc-300/70 bg-black/70 px-5 py-2 text-sm font-semibold text-zinc-100 backdrop-blur transition-transform hover:scale-105"
              >
                ← Step back out
              </button>
            </>
          ) : host.interactions && host.interactions.length > 0 ? (
            !walked ? (
              showHints ? (
                <div className="rounded-full border border-zinc-700/60 bg-black/60 px-4 py-2 text-center text-[12px] text-zinc-300 backdrop-blur">
                  🚶 Walk forward (hold ▲ / tilt forward) to reach the door…
                </div>
              ) : null
            ) : (
              host.interactions.map((it) => (
                <button
                  key={it.id}
                  onClick={() => onEnter(it)}
                  className="mys-pulse pointer-events-auto rounded-full border border-amber-400/70 bg-amber-500/20 px-5 py-2 text-sm font-semibold text-amber-100 backdrop-blur transition-transform hover:scale-105 hover:bg-amber-500/30"
                >
                  {it.icon} {it.label}
                </button>
              ))
            )
          ) : null}
        </div>
      )}
    </section>
  );
}
