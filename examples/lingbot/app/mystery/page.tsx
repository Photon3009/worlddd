"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LingbotProvider } from "@reactor-models/lingbot";
import {
  ZENITH_CASE,
  findHost,
  storyTimeToMinutes,
  type MysteryHost,
} from "../lib/mystery";
import { HostCard } from "../components/mystery/HostCard";
import { LoopTimer } from "../components/mystery/LoopTimer";
import { ClueNotebook } from "../components/mystery/ClueNotebook";
import { MysteryStage } from "../components/mystery/MysteryStage";

// Mint a fresh JWT per Coordinator hop — same resolver the classic app and
// the other experiences use. See app/LingbotApp.tsx for why it's a resolver
// and not a static string.
async function fetchToken(): Promise<string> {
  const r = await fetch("/api/reactor/token");
  if (!r.ok) throw new Error(`Token fetch failed: ${r.status}`);
  const { jwt } = (await r.json()) as { jwt: string };
  return jwt;
}

// ── "The 11th Hour Protocol" — game shell (steps 1–3) ───────────────────
//
// This is the additive Detective HUD. It mirrors the structure of the other
// standalone experiences (/fly, /duo, /tilt): its own route, its own header,
// a "← Back" link home. The classic Lingbot app is untouched.
//
// Three phases drive the screen:
//   • lobby    — the "Construct": read the case, pick a host to inhabit.
//   • loop     — the live hour: a ticking clock, your host's edge + blind
//                spot, and a notebook that fills as your host perceives
//                clues at their story time.
//   • collapse — midnight: the loop resets to the debrief whiteboard, where
//                you see what you've gathered and what's still locked, then
//                dive again as someone else.
//
// WHAT'S DELIBERATELY STUBBED FOR NOW (next steps):
//   • Step 4 — the world panel below shows the host's POV reference image as
//     a cinematic placeholder. Wiring a live <LingbotProvider> + auto-start
//     of the host's `prompt` (the walkable station) plugs in here, reusing
//     the proven ScenePicker start-flow.
//   • Step 5 — interrogating NPC suspects (Long Live 2.0).
//   • Step 6 — formal accusation + the choreographed "Golden Loop".
//
// The clock here is COMPRESSED: the 60 in-story minutes play out over
// LOOP_SECONDS real seconds so the loop is demoable in well under two
// minutes. Bump it toward 3600 for a true-to-fiction hour.
const LOOP_SECONDS = 90;

type Phase = "lobby" | "loop" | "collapse";

const caseData = ZENITH_CASE;

export default function MysteryPage() {
  const [phase, setPhase] = useState<Phase>("lobby");
  const [hostId, setHostId] = useState<string | null>(null);
  const [loop, setLoop] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  // Clues persist across loops — that's the whole "knowledge is progression"
  // engine. You keep what every past host perceived.
  const [discovered, setDiscovered] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  // Refs so the 1Hz interval reads the latest host + discovered set without
  // re-subscribing every tick.
  const hostIdRef = useRef<string | null>(null);
  const discoveredRef = useRef<Set<string>>(discovered);
  useEffect(() => {
    hostIdRef.current = hostId;
  }, [hostId]);
  useEffect(() => {
    discoveredRef.current = discovered;
  }, [discovered]);

  const host = findHost(caseData, hostId);

  // The single loop heartbeat. Increments the clock, reveals any clue whose
  // story time has arrived AND that the inhabited host can actually perceive,
  // then collapses the loop at midnight.
  useEffect(() => {
    if (phase !== "loop") return;
    const handle = setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        const storyMin = (next / LOOP_SECONDS) * caseData.loopMinutes;
        const who = hostIdRef.current;

        for (const clue of caseData.clues) {
          if (discoveredRef.current.has(clue.id)) continue;
          if (storyTimeToMinutes(clue.storyTime) > storyMin) continue;
          if (!who || !clue.perceivableBy.includes(who)) continue;
          discoveredRef.current.add(clue.id);
          setDiscovered(new Set(discoveredRef.current));
          setToast(clue.title);
        }

        if (next >= LOOP_SECONDS) {
          setPhase("collapse");
          return LOOP_SECONDS;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(handle);
  }, [phase, loop]);

  // Auto-dismiss the discovery toast.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  function dive() {
    if (!hostId) return;
    setElapsed(0);
    setToast(null);
    setPhase("loop");
  }

  function nextLoop() {
    setLoop((n) => n + 1);
    setElapsed(0);
    setHostId(null);
    setPhase("lobby");
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/40 px-4 py-3 lg:px-6">
        <div className="flex items-baseline gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            🕵️ The 11th Hour Protocol
          </h1>
          <span className="hidden text-[11px] uppercase tracking-wider text-zinc-500 sm:inline">
            {caseData.station} · {caseData.year} · Loop {loop}
          </span>
        </div>
        <Link
          href="/"
          className="rounded-md border border-zinc-700 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300 hover:border-brand hover:text-brand"
        >
          ← Back
        </Link>
      </header>

      {phase === "lobby" && (
        <Lobby
          loop={loop}
          discovered={discovered}
          selectedId={hostId}
          onSelect={setHostId}
          onDive={dive}
        />
      )}

      {phase === "loop" && host && (
        <Loop
          host={host}
          loop={loop}
          elapsed={elapsed}
          discovered={discovered}
          toast={toast}
        />
      )}

      {phase === "collapse" && (
        <Collapse loop={loop} discovered={discovered} onNextLoop={nextLoop} />
      )}
    </div>
  );
}

// ── Phase: The Construct (lobby) ────────────────────────────────────────

function Lobby({
  loop,
  discovered,
  selectedId,
  onSelect,
  onDive,
}: {
  loop: number;
  discovered: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDive: () => void;
}) {
  const selected = findHost(caseData, selectedId);
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 lg:px-6">
      <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900/70 to-zinc-950 p-5">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-zinc-500">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          The Construct · Neural link stable · Loop {loop}
        </div>
        <h2 className="mt-2 text-lg font-semibold text-zinc-100">
          {caseData.title}
        </h2>
        <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-zinc-400">
          {caseData.premise}
        </p>
      </div>

      <div className="mt-5 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-zinc-200">Choose a host to inhabit</h3>
        <span className="text-[11px] text-zinc-500">
          {discovered.size}/{caseData.clues.length} clues woven so far
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {caseData.hosts.map((h) => (
          <HostCard
            key={h.id}
            host={h}
            selected={selectedId === h.id}
            onSelect={onSelect}
          />
        ))}
      </div>

      <div className="sticky bottom-0 mt-5 flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950/90 p-4 backdrop-blur">
        <div className="min-w-0 flex-1">
          {selected ? (
            <p className="truncate text-[12px] text-zinc-300">
              <span className="text-lg">{selected.icon}</span>{" "}
              <span className="font-semibold text-zinc-100">{selected.name}</span>{" "}
              <span className="text-zinc-500">— {selected.spawnNote}</span>
            </p>
          ) : (
            <p className="text-[12px] text-zinc-500">
              Select a crew member, then dive into their final hour.
            </p>
          )}
        </div>
        <button
          onClick={onDive}
          disabled={!selected}
          className="shrink-0 rounded-md bg-brand px-5 py-2 text-sm font-semibold text-brand-fg transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          ⟢ Dive
        </button>
      </div>
    </main>
  );
}

// ── Phase: The 60 Minutes (loop) ────────────────────────────────────────

function Loop({
  host,
  loop,
  elapsed,
  discovered,
  toast,
}: {
  host: MysteryHost;
  loop: number;
  elapsed: number;
  discovered: Set<string>;
  toast: string | null;
}) {
  return (
    <main className="flex flex-1 flex-col gap-4 p-4 lg:flex-row lg:gap-6 lg:p-6">
      {/* The live LingBot world for this host. A fresh session per
          host+loop, so inhabiting a new crew member spins up cleanly.
          MysteryStage auto-starts host.prompt and wires WASD/arrow input. */}
      <LingbotProvider
        key={`mystery-${host.id}-${loop}`}
        getJwt={fetchToken}
        connectOptions={{ autoConnect: true }}
      >
        <MysteryStage host={host} toast={toast} />
      </LingbotProvider>

      <aside className="flex w-full flex-col gap-4 lg:w-80 lg:shrink-0">
        <LoopTimer
          elapsed={elapsed}
          total={LOOP_SECONDS}
          loopMinutes={caseData.loopMinutes}
        />
        <HostCard host={host} variant="compact" />
        <div className="flex min-h-0 flex-1">
          <ClueNotebook
            caseData={caseData}
            discovered={discovered}
            currentHostId={host.id}
          />
        </div>
      </aside>
    </main>
  );
}

// ── Phase: The Collapse + Debrief ───────────────────────────────────────

function Collapse({
  loop,
  discovered,
  onNextLoop,
}: {
  loop: number;
  discovered: Set<string>;
  onNextLoop: () => void;
}) {
  const all = discovered.size === caseData.clues.length;
  const remaining = caseData.clues.length - discovered.size;
  const [accuse, setAccuse] = useState(false);
  const saboteur = findHost(caseData, caseData.solution.saboteurId);

  return (
    <main className="relative mx-auto w-full max-w-4xl flex-1 px-4 py-6 lg:px-6">
      {/* The white-out flash on eject. */}
      <div className="pointer-events-none fixed inset-0 z-20 animate-[flash_0.9s_ease-out_forwards] bg-white" />
      <style>{`@keyframes flash{0%{opacity:1}100%{opacity:0}}`}</style>

      <div className="rounded-xl border border-rose-900/50 bg-gradient-to-b from-rose-950/30 to-zinc-950 p-5">
        <div className="text-[10px] uppercase tracking-wider text-rose-400">
          ✸ Reactor breach · Midnight · Loop {loop} collapsed
        </div>
        <h2 className="mt-2 text-lg font-semibold text-zinc-100">The Debrief</h2>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-zinc-400">
          The link snaps and you're thrown back to the Construct. Everything
          your host perceived is yours to keep. Compare notes, then dive again
          as someone else — a different body sees what this one never could.
        </p>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_280px]">
        <ClueNotebook
          caseData={caseData}
          discovered={discovered}
          title="Debrief Whiteboard"
        />

        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              Loop status
            </div>
            <p className="mt-2 text-[13px] text-zinc-300">
              {all ? (
                <>
                  Every thread is woven. The full timeline is in your hands —
                  it&apos;s time to name the Saboteur.
                </>
              ) : (
                <>
                  <span className="font-semibold text-amber-300">
                    {remaining} secret{remaining === 1 ? "" : "s"}
                  </span>{" "}
                  still locked. Swap to a host who can reach them and dive
                  again.
                </>
              )}
            </p>
          </div>

          {all && !accuse && (
            <button
              onClick={() => setAccuse(true)}
              className="rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              ⚖ Name the Saboteur
            </button>
          )}

          {all && accuse && saboteur && (
            <div className="rounded-lg border border-rose-700/60 bg-rose-950/30 p-4">
              <div className="text-[10px] uppercase tracking-wider text-rose-400">
                Verdict
              </div>
              <p className="mt-2 text-sm text-zinc-100">
                <span className="text-lg">{saboteur.icon}</span>{" "}
                <span className="font-semibold">{saboteur.name}</span>
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-zinc-300">
                {caseData.solution.motive}
              </p>
              <p className="mt-2 text-[12px] text-zinc-400">
                Device: {caseData.solution.deviceLocation} · Pod code{" "}
                <span className="font-mono text-zinc-200">
                  {caseData.solution.passcode}
                </span>
              </p>
              <p className="mt-3 text-[11px] text-zinc-500">
                Next: the choreographed “Golden Loop” to defuse it in time
                (step 6).
              </p>
            </div>
          )}

          <button
            onClick={onNextLoop}
            className="rounded-md border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-200 hover:border-brand hover:text-brand"
          >
            ↻ Next Loop
          </button>
        </div>
      </div>
    </main>
  );
}
