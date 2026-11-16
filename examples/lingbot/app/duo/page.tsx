"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { LingbotProvider } from "@reactor-models/lingbot";
import { SCENES } from "../lib/scenes";
import { DuoPane } from "../components/DuoPane";
import { useRaceSounds } from "../lib/useRaceSounds";
import {
  ROUND_SECONDS,
  ROUNDS_TO_WIN,
  SPAWN_EVERY_MS,
  EMPTY_FX,
  type Movement,
  type PlayerRT,
  type RaceFX,
  makePlayerRT,
  randomPickupKind,
  tickGain,
  applyGrab,
  snapshotFX,
} from "../lib/race";

// ── Shivam2 · split-screen co-op RACE ───────────────────────────────────
// Two independent Lingbot sessions side-by-side from the same scene. Player 1
// drives the left character (keyboard WASD + Space to grab); Player 2 scans the
// QR and drives the right one by TILTING THEIR PHONE (gyroscope → movement,
// relayed in) + tapping GRAB. While a round is live every bit of motion scores
// — but the race is shaped by:
//
//   • combo multiplier  — sustained forward driving ramps points up to 2×
//   • power-ups          — ⚡ boost, ⭐ bonus, 🛡️ shield (grab them)
//   • hazards            — 🌩️ storm, 🪨 rockslide (grabbing one HURTS)
//   • best of three      — first to two round wins takes the match
//
// Game phases:
//   lobby     → both scenes live, characters HELD STILL, waiting for P2
//   countdown → 3·2·1
//   playing   → input applied + scored, pickups spawn, 45s clock
//   finished  → round/match banner; replay returns to countdown
//
// The host owns ALL input, pickups and scoring (P1 keyboard + P2 relay) so the
// score is a single source of truth; the panes just render what they're told.

type Phase = "lobby" | "countdown" | "playing" | "finished";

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
  const [winner, setWinner] = useState<0 | 1 | 2 | null>(null); // round winner
  const [matchWinner, setMatchWinner] = useState<0 | 1 | 2 | null>(null);
  const [matchWins, setMatchWins] = useState<{ 1: number; 2: number }>({ 1: 0, 2: 0 });
  const [p1FX, setP1FX] = useState<RaceFX>(EMPTY_FX);
  const [p2FX, setP2FX] = useState<RaceFX>(EMPTY_FX);

  const sounds = useRaceSounds();

  const wsRef = useRef<WebSocket | null>(null);
  const p1Bus = useMemo(() => new EventTarget(), []);
  const p2Bus = useMemo(() => new EventTarget(), []);

  // Authoritative refs read by the game-loop intervals (which capture stale
  // state otherwise). Mirror the render state where the loop needs it live.
  const phaseRef = useRef<Phase>("lobby");
  phaseRef.current = phase;
  const countRef = useRef(3);
  countRef.current = count;
  const winnerRef = useRef<0 | 1 | 2 | null>(null);
  winnerRef.current = winner;
  const matchWinnerRef = useRef<0 | 1 | 2 | null>(null);
  matchWinnerRef.current = matchWinner;
  const matchWinsRef = useRef<{ 1: number; 2: number }>({ 1: 0, 2: 0 });
  const timeLeftRef = useRef(ROUND_SECONDS);

  const p1Move = useRef<Movement>("idle");
  const p2Move = useRef<Movement>("idle");
  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const p1RT = useRef<PlayerRT>(makePlayerRT());
  const p2RT = useRef<PlayerRT>(makePlayerRT());

  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];

  useEffect(() => {
    setRoom(Math.random().toString(36).slice(2, 6).toUpperCase());
    fetch("/api/lan")
      .then((r) => r.json())
      .then((d: { ip: string }) => setLanIp(d.ip))
      .catch(() => setLanIp("localhost"));
  }, []);

  // Push current game state to the phone(s). Reads refs so it's correct when
  // called from inside an interval.
  const broadcast = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const pk = p2RT.current.pickup;
    ws.send(
      JSON.stringify({
        type: "game",
        phase: phaseRef.current,
        count: countRef.current,
        p1: p1ScoreRef.current,
        p2: p2ScoreRef.current,
        timeLeft: Math.ceil(timeLeftRef.current),
        winner: winnerRef.current,
        matchWinner: matchWinnerRef.current,
        m1: matchWinsRef.current[1],
        m2: matchWinsRef.current[2],
        round: matchWinsRef.current[1] + matchWinsRef.current[2] + 1,
        p2pick: pk
          ? { icon: snapshotFX(p2RT.current, performance.now()).pickup?.icon }
          : null,
      }),
    );
  }, []);

  const addScore = useCallback((player: 1 | 2, delta: number) => {
    if (player === 1) {
      p1ScoreRef.current = Math.max(0, p1ScoreRef.current + delta);
      setP1Score(p1ScoreRef.current);
    } else {
      p2ScoreRef.current = Math.max(0, p2ScoreRef.current + delta);
      setP2Score(p2ScoreRef.current);
    }
  }, []);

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

  // Resolve a grab against the player's floating pickup (if any).
  const grab = useCallback(
    (player: 1 | 2) => {
      if (phaseRef.current !== "playing") return;
      const rt = player === 1 ? p1RT.current : p2RT.current;
      const pk = rt.pickup;
      if (!pk) return;
      rt.pickup = null;
      const { outcome, scoreDelta } = applyGrab(rt, pk.kind, performance.now());
      if (scoreDelta) addScore(player, scoreDelta);
      if (outcome === "bonus") sounds.bonus();
      else if (outcome === "shield" || outcome === "blocked") sounds.shield();
      else if (outcome === "boost") sounds.grab();
      else sounds.hazard(); // storm / rock
    },
    [addScore, sounds],
  );

  // Connect to the relay as host: receive P2 input (move / grab) + peer count.
  useEffect(() => {
    if (!room) return;
    const ws = new WebSocket(`ws://${window.location.hostname}:3001`);
    wsRef.current = ws;
    ws.onopen = () =>
      ws.send(JSON.stringify({ type: "join", room, role: "host" }));
    ws.onmessage = (e) => {
      let m: { type?: string; movement?: Movement; grab?: boolean; count?: number };
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.type === "input") {
        if (m.grab) grab(2);
        else if (m.movement) applyMove(2, m.movement);
      } else if (m.type === "peer" && typeof m.count === "number") {
        setPeers(m.count);
      }
    };
    return () => ws.close();
  }, [room, applyMove, grab]);

  // Player 1 keyboard (host): WASD to move, Space to grab.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        grab(1);
        return;
      }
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
  }, [applyMove, grab]);

  // Countdown 3→GO. At GO, reset scores + per-player effects for the round.
  useEffect(() => {
    if (phase !== "countdown") return;
    setCount(3);
    sounds.tick();
    let c = 3;
    const id = setInterval(() => {
      c -= 1;
      if (c <= 0) {
        clearInterval(id);
        p1ScoreRef.current = 0;
        p2ScoreRef.current = 0;
        p1RT.current = makePlayerRT();
        p2RT.current = makePlayerRT();
        setP1Score(0);
        setP2Score(0);
        setP1FX(EMPTY_FX);
        setP2FX(EMPTY_FX);
        setWinner(null);
        setTimeLeft(ROUND_SECONDS);
        timeLeftRef.current = ROUND_SECONDS;
        sounds.go();
        setPhase("playing");
      } else {
        setCount(c);
        sounds.tick();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, sounds]);

  // Pickup spawner: while playing, hand each player a fresh pickup whenever
  // their slot is empty.
  useEffect(() => {
    if (phase !== "playing") return;
    const spawn = () => {
      const now = performance.now();
      if (!p1RT.current.pickup)
        p1RT.current.pickup = { kind: randomPickupKind(), spawnAt: now };
      if (!p2RT.current.pickup)
        p2RT.current.pickup = { kind: randomPickupKind(), spawnAt: now };
    };
    const id = setInterval(spawn, SPAWN_EVERY_MS);
    const first = setTimeout(spawn, 1200); // seed soon after GO
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [phase]);

  // Scoring + clock + HUD sync during play.
  useEffect(() => {
    if (phase !== "playing") return;
    const start = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      addScoreDirect(1, tickGain(p1RT.current, p1Move.current, now));
      addScoreDirect(2, tickGain(p2RT.current, p2Move.current, now));
      setP1Score(p1ScoreRef.current);
      setP2Score(p2ScoreRef.current);
      setP1FX(snapshotFX(p1RT.current, now));
      setP2FX(snapshotFX(p2RT.current, now));

      const left = Math.max(0, ROUND_SECONDS - (now - start) / 1000);
      timeLeftRef.current = left;
      setTimeLeft(left);
      broadcast();

      if (left <= 0) {
        clearInterval(id);
        const w: 0 | 1 | 2 =
          p1ScoreRef.current === p2ScoreRef.current
            ? 0
            : p1ScoreRef.current > p2ScoreRef.current
              ? 1
              : 2;
        setWinner(w);
        winnerRef.current = w;
        if (w !== 0) {
          matchWinsRef.current[w] += 1;
          setMatchWins({ ...matchWinsRef.current });
          if (matchWinsRef.current[w] >= ROUNDS_TO_WIN) {
            matchWinnerRef.current = w;
            setMatchWinner(w);
          }
        }
        // Freeze both characters.
        p1Move.current = "idle";
        p2Move.current = "idle";
        p1Bus.dispatchEvent(new CustomEvent("move", { detail: { movement: "idle" } }));
        p2Bus.dispatchEvent(new CustomEvent("move", { detail: { movement: "idle" } }));
        setP1FX(EMPTY_FX);
        setP2FX(EMPTY_FX);
        sounds.win();
        setPhase("finished");
      }
    }, 100);
    return () => clearInterval(id);
    // addScoreDirect is a stable closure over refs defined below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, p1Bus, p2Bus, broadcast, sounds]);

  // Write a score delta straight to the refs (no setState — the loop batches
  // setP*Score once per tick above).
  const addScoreDirect = (player: 1 | 2, delta: number) => {
    if (delta === 0) return;
    if (player === 1) p1ScoreRef.current = Math.max(0, p1ScoreRef.current + delta);
    else p2ScoreRef.current = Math.max(0, p2ScoreRef.current + delta);
  };

  // Keep the phone in sync on every meaningful (non-tick) change too.
  useEffect(() => {
    broadcast();
  }, [phase, count, peers, winner, matchWinner, matchWins, broadcast]);

  const startCountdown = () => {
    sounds.unlock();
    setPhase("countdown");
  };

  const nextRound = () => {
    if (matchWinnerRef.current) {
      // Champion decided → reset the match.
      matchWinsRef.current = { 1: 0, 2: 0 };
      setMatchWins({ 1: 0, 2: 0 });
      matchWinnerRef.current = null;
      setMatchWinner(null);
    }
    setPhase("countdown");
  };

  const joinUrl = room && lanIp ? `http://${lanIp}:3000/play?room=${room}` : null;
  const lead1 = p1Score > p2Score;
  const lead2 = p2Score > p1Score;
  const round = matchWins[1] + matchWins[2] + 1;

  const pip = (filled: boolean, color: string) => (
    <span
      className="inline-block h-2.5 w-2.5 rounded-full"
      style={{ background: filled ? color : "#3f3f46" }}
    />
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/40 px-4 py-3 lg:px-6">
        <div className="flex items-baseline gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            Shivam2 · Movement Race
          </h1>
          <span className="hidden text-[11px] uppercase tracking-wider text-zinc-500 sm:inline">
            Grab power-ups · dodge hazards · best of three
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
              fx={p1FX}
              grabKey="SPACE"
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
              fx={p2FX}
            />
          </LingbotProvider>

          {/* Lobby banner — controls locked until GO, phone must join first. */}
          {phase === "lobby" && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
              <div className="rounded-full border border-zinc-700 bg-black/80 px-4 py-2 text-center text-xs font-medium text-zinc-200 backdrop-blur sm:text-sm">
                {peers < 1
                  ? "🔒 Scan the QR with a phone to enable Start — WASD is locked until the race begins"
                  : "✅ Player 2 connected — press “Start race”. Controls unlock at GO"}
              </div>
            </div>
          )}

          {/* Center HUD overlay: countdown / round + match result */}
          {(phase === "countdown" || phase === "finished") && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <div className="pointer-events-auto rounded-2xl border border-zinc-700 bg-black/80 px-10 py-8 text-center backdrop-blur">
                {phase === "countdown" ? (
                  <div className="text-7xl font-black text-brand">{count}</div>
                ) : (
                  <>
                    {matchWinner ? (
                      <div className="text-2xl font-black text-zinc-100">
                        Player {matchWinner} wins the match! 🏆
                      </div>
                    ) : (
                      <div className="text-2xl font-black text-zinc-100">
                        {winner === 0
                          ? "Round tied!"
                          : `Player ${winner} takes round ${round - 1}`}
                      </div>
                    )}
                    <div className="mt-2 font-mono text-sm text-zinc-400">
                      {p1Score} – {p2Score}
                    </div>
                    <div className="mt-3 flex items-center justify-center gap-1.5">
                      {pip(matchWins[1] >= 1, P1)}
                      {pip(matchWins[1] >= 2, P1)}
                      <span className="mx-2 text-xs text-zinc-600">match</span>
                      {pip(matchWins[2] >= 1, P2)}
                      {pip(matchWins[2] >= 2, P2)}
                    </div>
                    <button
                      onClick={nextRound}
                      className="mt-4 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-brand-fg hover:opacity-90"
                    >
                      {matchWinner ? "New match" : "Next round"}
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
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
              <span>
                {phase === "playing"
                  ? "Time left"
                  : phase === "finished"
                    ? "Final"
                    : "Round"}
              </span>
              <span>
                best of {ROUNDS_TO_WIN * 2 - 1} · rd {Math.min(round, ROUNDS_TO_WIN * 2 - 1)}
              </span>
            </div>
            <div className="mt-1 font-mono text-4xl font-bold tabular-nums text-zinc-100">
              {phase === "playing" ? `${Math.ceil(timeLeft)}s` : `${ROUND_SECONDS}s`}
            </div>

            {/* Match pips */}
            <div className="mt-2 flex items-center justify-center gap-1.5">
              {pip(matchWins[1] >= 1, P1)}
              {pip(matchWins[1] >= 2, P1)}
              <span className="mx-1 text-[10px] text-zinc-600">vs</span>
              {pip(matchWins[2] >= 1, P2)}
              {pip(matchWins[2] >= 2, P2)}
            </div>

            {phase === "lobby" && (
              <button
                onClick={startCountdown}
                disabled={peers < 1}
                className="mt-3 w-full rounded-md bg-brand px-4 py-2 text-sm font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
              >
                {peers < 1 ? "Waiting for Player 2…" : "Start race"}
              </button>
            )}
            {phase === "playing" && (
              <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                <div className="rounded-md bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">
                    P1 {p1FX.multiplier > 1 ? `×${p1FX.multiplier.toFixed(2)}` : ""}
                  </div>
                  <div className="font-mono text-lg" style={{ color: P1 }}>
                    {p1Score}
                  </div>
                </div>
                <div className="rounded-md bg-zinc-950 p-2">
                  <div className="text-[10px] text-zinc-500">
                    P2 {p2FX.multiplier > 1 ? `×${p2FX.multiplier.toFixed(2)}` : ""}
                  </div>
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
              P1: <b>WASD</b> to move, <b>Space</b> to grab. P2 <b>tilts their
              phone</b> to steer + taps <b>GRAB</b>. <b>⚡⭐🛡️ grab</b> for bonus
              points · <b>🌩️🪨 avoid</b>. Combo builds while you hold forward.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
