"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ── Shivam2 · phone controller ──────────────────────────────────────────
// A dumb, mobile-first WASD pad. Holds NO Lingbot session — it opens a
// WebSocket to the relay (same host that served this page, :3001), joins the
// room from ?room=XYZ, relays movement presses, and renders the live game
// state the host broadcasts back (countdown, scores, winner).

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";
type Phase = "lobby" | "countdown" | "playing" | "finished";

const PAD: { key: Movement; label: string; pos: string }[] = [
  { key: "forward", label: "W", pos: "col-start-2 row-start-1" },
  { key: "strafe_left", label: "A", pos: "col-start-1 row-start-2" },
  { key: "back", label: "S", pos: "col-start-2 row-start-2" },
  { key: "strafe_right", label: "D", pos: "col-start-3 row-start-2" },
];

interface Game {
  phase: Phase;
  count: number;
  p1: number;
  p2: number;
  timeLeft: number;
  winner: 0 | 1 | 2 | null;
}

export default function PlayPage() {
  const [room, setRoom] = useState("");
  const [connected, setConnected] = useState(false);
  const [active, setActive] = useState<Movement>("idle");
  const [game, setGame] = useState<Game | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRoom((params.get("room") ?? "").toUpperCase());
  }, []);

  useEffect(() => {
    if (!room) return;
    const ws = new WebSocket(`ws://${window.location.hostname}:3001`);
    wsRef.current = ws;
    ws.onopen = () =>
      ws.send(JSON.stringify({ type: "join", room, role: "controller" }));
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data) as { type?: string } & Partial<Game>;
        if (m.type === "joined") setConnected(true);
        else if (m.type === "game") setGame(m as Game);
      } catch {
        /* ignore */
      }
    };
    ws.onclose = () => setConnected(false);
    return () => ws.close();
  }, [room]);

  const send = useCallback(
    (movement: Movement) => {
      setActive(movement);
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input", room, movement }));
      }
    },
    [room],
  );

  if (!room) {
    return (
      <main className="grid min-h-screen place-items-center bg-zinc-950 p-6 text-center text-zinc-300">
        <p>
          No room code. Scan the QR on the host screen, or open{" "}
          <code className="text-brand">/play?room=CODE</code>.
        </p>
      </main>
    );
  }

  const playing = game?.phase === "playing";
  const youWon = game?.phase === "finished" && game.winner === 2;
  const tie = game?.phase === "finished" && game.winner === 0;

  // Banner above the pad reflects the round state.
  let banner = "Connecting…";
  if (connected) {
    if (!game || game.phase === "lobby") banner = "Get ready — wait for Start";
    else if (game.phase === "countdown") banner = `Starting in ${game.count}…`;
    else if (game.phase === "playing") banner = `GO! ${Math.ceil(game.timeLeft)}s left`;
    else banner = youWon ? "You win! 🏆" : tie ? "It's a tie!" : "You lose";
  }

  return (
    <main className="flex min-h-screen touch-none select-none flex-col bg-zinc-950 p-5 text-zinc-100">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Player 2</h1>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            connected ? "bg-active/20 text-active" : "bg-zinc-800 text-zinc-400"
          }`}
        >
          {connected ? `● Room ${room}` : "connecting…"}
        </span>
      </div>

      {/* Scoreboard */}
      <div className="mt-3 flex items-center justify-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
        <div className="text-center">
          <div className="text-[10px] uppercase text-zinc-500">You</div>
          <div className="font-mono text-2xl font-bold text-[color:var(--reactor-color-flora-light)]">
            {game?.p2 ?? 0}
          </div>
        </div>
        <div className="text-zinc-600">vs</div>
        <div className="text-center">
          <div className="text-[10px] uppercase text-zinc-500">P1</div>
          <div className="font-mono text-2xl font-bold text-brand">
            {game?.p1 ?? 0}
          </div>
        </div>
      </div>

      <p
        className={`mt-3 text-center text-base font-semibold ${
          playing ? "text-active" : youWon ? "text-brand" : "text-zinc-300"
        }`}
      >
        {banner}
      </p>

      {/* WASD pad */}
      <div className="mt-auto grid grid-cols-3 grid-rows-2 gap-3 self-center pb-[env(safe-area-inset-bottom)]">
        {PAD.map((b) => (
          <button
            key={b.key}
            disabled={!playing}
            className={`${b.pos} grid h-24 w-24 place-items-center rounded-2xl border text-3xl font-bold transition-colors disabled:opacity-30 ${
              active === b.key
                ? "border-brand bg-brand text-brand-fg"
                : "border-zinc-700 bg-zinc-900 text-zinc-200 active:border-brand"
            }`}
            onPointerDown={(e) => {
              e.preventDefault();
              send(b.key);
            }}
            onPointerUp={() => send("idle")}
            onPointerLeave={() => active === b.key && send("idle")}
            onPointerCancel={() => send("idle")}
          >
            {b.label}
          </button>
        ))}
      </div>
      <p className="mt-6 text-center text-[11px] text-zinc-600">
        Shivam2 · Lingbot co-op race
      </p>
    </main>
  );
}
