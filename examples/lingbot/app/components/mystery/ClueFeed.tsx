"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ACCENTS, type Clue, type MysteryHost } from "../../lib/mystery";
import { Avatar } from "./Avatar";

// The live "perceptions" feed. While you inhabit a host, what they notice
// arrives one message at a time — a chat of their senses — and each new line
// is spoken aloud (browser speech synthesis, the Lingbot video itself is
// silent). Resets every dive, so it reads as THIS host's stream of
// consciousness through their final hour.
//
// `clues` is the running list of clues perceived THIS loop, in reveal order;
// the page appends to it as story-time passes. We add an opening narration
// line from the host's spawn note so the feed is alive from second one.

interface Msg {
  id: string;
  time: string;
  title: string;
  text: string;
  intro: boolean;
}

export function ClueFeed({
  host,
  clues,
}: {
  host: MysteryHost;
  clues: Clue[];
}) {
  const a = ACCENTS[host.accent];
  const [muted, setMuted] = useState(false);
  const spokenRef = useRef<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages: Msg[] = useMemo(
    () => [
      {
        id: "intro",
        time: "11:00",
        title: `${host.crewName} · ${host.shortName}`,
        text: host.spawnNote,
        intro: true,
      },
      ...clues.map((c) => ({
        id: c.id,
        time: c.storyTime,
        title: c.title,
        text: c.detail,
        intro: false,
      })),
    ],
    [host, clues],
  );

  // Speak each message exactly once, as it appears.
  useEffect(() => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    for (const m of messages) {
      if (spokenRef.current.has(m.id)) continue;
      spokenRef.current.add(m.id);
      if (synth && !muted) {
        const u = new SpeechSynthesisUtterance(
          m.intro ? m.text : `${m.title}. ${m.text}`,
        );
        u.rate = 1.0;
        u.pitch = m.intro ? 0.95 : 1.0;
        synth.speak(u);
      }
    }
    // keep the newest message in view
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, muted]);

  // Reset spoken tracking when the host changes (new dive), and stop any
  // speech when the feed unmounts.
  useEffect(() => {
    spokenRef.current = new Set();
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, [host.id]);

  function toggleMute() {
    setMuted((m) => {
      const next = !m;
      if (next && typeof window !== "undefined") window.speechSynthesis?.cancel();
      return next;
    });
  }

  return (
    <div className="mys-panel flex min-h-0 flex-1 flex-col rounded-xl p-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          ◈ Perceptions
        </span>
        <button
          onClick={toggleMute}
          className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300 transition-colors hover:border-cyan-400 hover:text-cyan-300"
          aria-pressed={muted}
          title={muted ? "Unmute narration" : "Mute narration"}
        >
          {muted ? "🔇 Muted" : "🔊 Audio"}
        </button>
      </div>

      <div ref={scrollRef} className="mt-2 flex-1 space-y-2 overflow-y-auto pr-1">
        {messages.map((m) => (
          <div key={m.id} className="mys-rise flex gap-2">
            <Avatar
              host={host}
              className={`mt-0.5 h-7 w-7 shrink-0 rounded-full ring-1 ${a.ring}`}
              emojiClass="text-xs"
            />
            <div
              className={`min-w-0 flex-1 rounded-2xl rounded-tl-sm border px-3 py-2 ${
                m.intro
                  ? "border-zinc-700/70 bg-zinc-800/50"
                  : `${a.border} ${a.bg}`
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-zinc-500">
                  {m.time}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    m.intro ? "text-zinc-300" : a.text
                  }`}
                >
                  {m.intro ? m.title : `🔎 ${m.title}`}
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-zinc-200">
                {m.text}
              </p>
            </div>
          </div>
        ))}

        {/* Waiting-for-next-perception ticker */}
        <div className="flex items-center gap-2 pl-9 text-[10px] text-zinc-600">
          <span className="mys-pulse text-cyan-400">●</span>
          <span>listening to the hour…</span>
        </div>
      </div>
    </div>
  );
}
