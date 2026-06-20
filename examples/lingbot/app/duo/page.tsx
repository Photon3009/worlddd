"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { LingbotProvider } from "@reactor-models/lingbot";
import { SCENES } from "../lib/scenes";
import { DuoPane } from "../components/DuoPane";

// ── Shivam2 · split-screen co-op RACE ───────────────────────────────────
// Two independent Lingbot sessions side-by-side from the same scene. Player 1
// drives the left character (keyboard WASD); Player 2 scans the QR and drives
// the right one from their phone. It's a movement race: while the round is
// live, every bit of motion scores points (forward worth most). Most points
// when the clock runs out wins.
//
// Game phases:
//   lobby     → both scenes live, characters HELD STILL, waiting for P2
//   countdown → 3·2·1
//   playing   → input applied + scored, 45s clock
//   finished  → winner banner; "Play again" returns to lobby
//
// The host owns ALL input + scoring (P1 keyboard + P2 relay) so the score is
// a single source of truth; the panes just render what they're told.

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";
type Phase = "lobby" | "countdown" | "playing" | "finished";

const ROUND_SECONDS = 45;
// How much each kind of motion is worth per 100ms tick. Forward = "real"
// progress; strafing less; reversing least; idle nothing.
const POINTS: Record<Movement, number> = {
  forward: 3,
  strafe_left: 2,
  strafe_right: 2,
  back: 1,
  idle: 0,
};
const KEYS: Record<string, Movement> = {
  w: "forward",
  s: "back",
  a: "strafe_left",
  d: "strafe_right",
};

const P1 = "#f5de8c"; // brand gold
const P2 = "#8fd6a0"; // flora green

async function fetchToken(): Promise<string> {
  const r = await fetch("/api/reactor/token");
  if (!r.ok) throw new Error(`Token fetch failed: ${r.status}`);
  const { jwt } = (await r.json()) as { jwt: string };
  return jwt;
}

export default function DuoPage() {
  const [room, setRoom] = useState<string | null>(null);
  const [lanIp, setLanIp] = useState<string | null>(null);
  const [sceneId, setSceneId] = useState(SCENES[0].id);
  const [peers, setPeers] = useState(0);

  const [phase, setPhase] = useState<Phase>("lobby");
  const [count, setCount] = useState(3);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [winner, setWinner] = useState<0 | 1 | 2 | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const p1Bus = useMemo(() => new EventTarget(), []);
  const p2Bus = useMemo(() => new EventTarget(), []);

  const phaseRef = useRef<Phase>("lobby");
  phaseRef.current = phase;
  const p1Move = useRef<Movement>("idle");
  const p2Move = useRef<Movement>("idle");
  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);

  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];

  // Room code + LAN IP on mount (client-only → no hydration mismatch).
  useEffect(() => {
    setRoom(Math.random().toString(36).slice(2, 6).toUpperCase());
    fetch("/api/lan")
      .then((r) => r.json())
      .then((d: { ip: string }) => setLanIp(d.ip))
      .catch(() => setLanIp("localhost"));
  }, []);

  // Push current game state to the phone(s).
  const broadcast = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "game",
          phase: phaseRef.current,
          count,
          p1: p1ScoreRef.current,
          p2: p2ScoreRef.current,
          timeLeft: Math.ceil(timeLeft),
          winner,
        }),
      );
    }
  }, [count, timeLeft, winner]);

  // Apply a movement for a player, GATED by phase: outside "playing" the
  // character is forced idle (this is what keeps them stopped in the lobby).
  const applyMove = useCallback(
    (player: 1 | 2, raw: Movement) => {
      const m: Movement = phaseRef.current === "playing" ? raw : "idle";
      if (player === 1) {
        p1Move.current = m;
        p1Bus.dispatchEvent(new CustomEvent("move", { detail: { movement: m } }));
      } else {
        p2Move.current = m;
        p2Bus.dispatchEvent(new CustomEvent("move", { detail: { movement: m } }));
      }
    },
    [p1Bus, p2Bus],
  );

  // Connect to the relay as host: receive P2 input + peer count.
  useEffect(() => {
    if (!room) return;
    const ws = new WebSocket(`ws://${window.location.hostname}:3001`);
    wsRef.current = ws;
    ws.onopen = () =>
      ws.send(JSON.stringify({ type: "join", room, role: "host" }));
    ws.onmessage = (e) => {
      let m: { type?: string; movement?: Movement; count?: number };
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.type === "input" && m.movement) applyMove(2, m.movement);
      else if (m.type === "peer" && typeof m.count === "number")
        setPeers(m.count);
    };
    return () => ws.close();
  }, [room, applyMove]);

  // Player 1 keyboard (host).
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const m = KEYS[e.key.toLowerCase()];
      if (m) {
        e.preventDefault();
        applyMove(1, m);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (KEYS[e.key.toLowerCase()]) {
        e.preventDefault();
        applyMove(1, "idle");
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [applyMove]);

  // Countdown 3→GO.
  useEffect(() => {
    if (phase !== "countdown") return;
    setCount(3);
    let c = 3;
    const id = setInterval(() => {
      c -= 1;
      if (c <= 0) {
        clearInterval(id);
        p1ScoreRef.current = 0;
        p2ScoreRef.current = 0;
        setP1Score(0);
        setP2Score(0);
        setWinner(null);
        setTimeLeft(ROUND_SECONDS);
        setPhase("playing");
      } else {
        setCount(c);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Scoring + clock during play.
  useEffect(() => {
    if (phase !== "playing") return;
    const start = performance.now();
    const id = setInterval(() => {
      p1ScoreRef.current += POINTS[p1Move.current];
      p2ScoreRef.current += POINTS[p2Move.current];
      setP1Score(p1ScoreRef.current);
      setP2Score(p2ScoreRef.current);
      const left = Math.max(0, ROUND_SECONDS - (performance.now() - start) / 1000);
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(id);
        const w: 0 | 1 | 2 =
          p1ScoreRef.current === p2ScoreRef.current
            ? 0
            : p1ScoreRef.current > p2ScoreRef.current
              ? 1
              : 2;
        setWinner(w);
        // Freeze both characters.
        p1Move.current = "idle";
        p2Move.current = "idle";
        p1Bus.dispatchEvent(new CustomEvent("move", { detail: { movement: "idle" } }));
        p2Bus.dispatchEvent(new CustomEvent("move", { detail: { movement: "idle" } }));
        setPhase("finished");
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, p1Bus, p2Bus]);

  // Keep the phone in sync on every meaningful change.
  useEffect(() => {
    broadcast();
  }, [phase, count, p1Score, p2Score, peers, winner, broadcast]);

  const joinUrl = room && lanIp ? `http://${lanIp}:3000/play?room=${room}` : null;
  const lead1 = p1Score > p2Score;
  const lead2 = p2Score > p1Score;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/40 px-4 py-3 lg:px-6">
        <div className="flex items-baseline gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            Shivam2 · Movement Race
          </h1>
          <span className="hidden text-[11px] uppercase tracking-wider text-zinc-500 sm:inline">
            Two characters · one scene · most movement wins
          </span>
        </div>
        <Link
          href="/"
          className="rounded-md border border-zinc-700 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300 hover:border-brand hover:text-brand"
        >
          ← Back
        </Link>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4 lg:flex-row lg:gap-6 lg:p-6">
        <section className="relative flex flex-1 flex-col gap-4 sm:flex-row">
          <LingbotProvider
            key={`p1-${scene.id}`}
            getJwt={fetchToken}
            connectOptions={{ autoConnect: true }}
          >
            <DuoPane
              scene={scene}
              inputBus={p1Bus}
              accent={P1}
              label="Player 1"
              score={p1Score}
              opponentScore={p2Score}
              leading={lead1}
            />
          </LingbotProvider>
          <LingbotProvider
            key={`p2-${scene.id}`}
            getJwt={fetchToken}
            connectOptions={{ autoConnect: true }}
          >
            <DuoPane
              scene={scene}
              inputBus={p2Bus}
              accent={P2}
              label="Player 2"
              score={p2Score}
              opponentScore={p1Score}
              leading={lead2}
            />
          </LingbotProvider>

          {/* Lobby banner — make it obvious controls are locked until GO and
              that a phone must join first. (The characters may drift on their
              own here — that's the scene's prompt motion, not player input.) */}
          {phase === "lobby" && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
              <div className="rounded-full border border-zinc-700 bg-black/80 px-4 py-2 text-center text-xs font-medium text-zinc-200 backdrop-blur sm:text-sm">
                {peers < 1
                  ? "🔒 Scan the QR with a phone to enable Start — WASD is locked until the race begins"
                  : "✅ Player 2 connected — press “Start race”. Controls unlock at GO"}
              </div>
            </div>
          )}

          {/* Center HUD overlay: countdown / winner */}
          {(phase === "countdown" || phase === "finished") && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <div className="pointer-events-auto rounded-2xl border border-zinc-700 bg-black/80 px-10 py-8 text-center backdrop-blur">
                {phase === "countdown" ? (
                  <div className="text-7xl font-black text-brand">{count}</div>
                ) : (
                  <>
                    <div className="text-2xl font-black text-zinc-100">
                      {winner === 0
                        ? "It's a tie!"
                        : `Player ${winner} wins! 🏆`}
                    </div>
                    <div className="mt-2 font-mono text-sm text-zinc-400">
                      {p1Score} – {p2Score}
                    </div>
                    <button
                      onClick={() => setPhase("countdown")}
                      className="mt-4 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-brand-fg hover:opacity-90"
                    >
                      Play again
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Side panel: timer / start / QR / scene */}
        <aside className="flex w-full flex-col gap-4 lg:w-72 lg:shrink-0">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 text-center">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              {phase === "playing"
                ? "Time left"
                : phase === "finished"
                  ? "Final"
                  : "Round"}
            </div>
            <div className="mt-1 font-mono text-4xl font-bold tabular-nums text-zinc-100">
              {phase === "playing"
                ? `${Math.ceil(timeLeft)}s`
                : `${ROUND_SECONDS}s`}
            </div>
            {phase === "lobby" && (
              <button
                onClick={() => setPhase("countdown")}
                disabled={peers < 1}
                className="mt-3 w-full rounded-md bg-brand px-4 py-2 text-sm font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
              >
                {peers < 1 ? "Waiting for Player 2…" : "Start race"}
              </button>
            )}
            {phase === "playing" && (
              <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                <div className="rounded-md bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">P1</div>
                  <div className="font-mono text-lg" style={{ color: P1 }}>
                    {p1Score}
                  </div>
                </div>
                <div className="rounded-md bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">P2</div>
                  <div className="font-mono text-lg" style={{ color: P2 }}>
                    {p2Score}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">
              Player 2 · scan to join
            </label>
            <div className="mt-3 grid place-items-center rounded-md bg-white p-3">
              {joinUrl ? (
                <QRCodeSVG value={joinUrl} size={172} />
              ) : (
                <div className="h-[172px] w-[172px] animate-pulse rounded bg-zinc-200" />
              )}
            </div>
            <p className="mt-3 text-center font-mono text-sm text-zinc-200">
              Room {room ?? "····"}
            </p>
            <p className="mt-2 text-center text-[11px]">
              {peers > 0 ? (
                <span className="text-active">● Player 2 connected</span>
              ) : (
                <span className="text-zinc-500">waiting for a phone…</span>
              )}
            </p>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">
              Scene (both players)
            </label>
            <select
              value={sceneId}
              onChange={(e) => setSceneId(e.target.value)}
              disabled={phase === "playing" || phase === "countdown"}
              className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-200 disabled:opacity-50"
            >
              {SCENES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="mt-2 text-[11px] leading-snug text-zinc-500">
              P1 drives left with <b>WASD</b>. P2 drives right from their phone.
              Most movement in {ROUND_SECONDS}s wins.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
