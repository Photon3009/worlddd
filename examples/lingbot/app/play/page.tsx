"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ── Shivam2 · phone controller (GYRO steering) ──────────────────────────
// Player 2's controller for the co-op race. Holds NO Lingbot session — it
// opens a WebSocket to the relay (same host that served this page, :3001),
// joins the room from ?room=XYZ, and STEERS BY TILTING THE PHONE: the device
// gyroscope (DeviceOrientation API) is mapped to a single movement direction
// and relayed to the host as { movement }, exactly the shape the host already
// applies. A GRAB button (relayed as { grab: true }) handles pickups.
//
// Tilt mapping (calibrated to however you hold the phone when you tap Enable /
// Recenter), dominant axis wins so it's always one clean direction:
//   tilt away / toward you → forward / back
//   roll left / right      → strafe_left / strafe_right
//
// iOS 13+ requires DeviceOrientationEvent.requestPermission() from a tap —
// hence the Enable button. No-sensor devices get a small d-pad fallback.

type Movement = "idle" | "forward" | "back" | "strafe_left" | "strafe_right";
type Phase = "lobby" | "countdown" | "playing" | "finished";

const DEADZONE = 10; // degrees of tilt ignored around neutral

const ARROWS: Record<Exclude<Movement, "idle">, string> = {
  forward: "▲",
  back: "▼",
  strafe_left: "◀",
  strafe_right: "▶",
};

// d-pad fallback layout (only shown when motion sensors are unavailable)
const PAD: { key: Movement; label: string; pos: string }[] = [
  { key: "forward", label: "▲", pos: "col-start-2 row-start-1" },
  { key: "strafe_left", label: "◀", pos: "col-start-1 row-start-2" },
  { key: "back", label: "▼", pos: "col-start-2 row-start-2" },
  { key: "strafe_right", label: "▶", pos: "col-start-3 row-start-2" },
];

interface Game {
  phase: Phase;
  count: number;
  p1: number;
  p2: number;
  timeLeft: number;
  winner: 0 | 1 | 2 | null;
  matchWinner: 0 | 1 | 2 | null;
  m1: number;
  m2: number;
  round: number;
  p2pick: { icon: string } | null;
}

export default function PlayPage() {
  const [room, setRoom] = useState("");
  const [connected, setConnected] = useState(false);
  const [active, setActive] = useState<Movement>("idle");
  const [game, setGame] = useState<Game | null>(null);

  const [enabled, setEnabled] = useState(false);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [noSensor, setNoSensor] = useState(false); // enabled but no events arrive
  const [att, setAtt] = useState({ roll: 0, pitch: 0 });

  const wsRef = useRef<WebSocket | null>(null);
  const neutralRef = useRef<{ beta: number; gamma: number } | null>(null);
  const lastMove = useRef<Movement>("idle");
  const gotEventRef = useRef(false); // any deviceorientation event seen yet?

  // Page served over plain http on a LAN ip → the gyro is blocked (secure
  // context required), so tilt silently does nothing. Surface the reason.
  const insecure =
    typeof window !== "undefined" &&
    window.location.protocol !== "https:" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1";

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

  // Relay a movement only when it actually changes (keeps the wire quiet; the
  // model reads at chunk boundaries anyway).
  const sendMove = useCallback(
    (movement: Movement) => {
      if (movement === lastMove.current) return;
      lastMove.current = movement;
      setActive(movement);
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input", room, movement }));
      }
    },
    [room],
  );

  const grab = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "input", room, grab: true }));
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(30);
      }
    }
  }, [room]);

  // Tilt → single dominant movement direction.
  const onOrient = useCallback(
    (e: DeviceOrientationEvent) => {
      gotEventRef.current = true;
      const beta = e.beta ?? 0; // front-back pitch
      const gamma = e.gamma ?? 0; // left-right roll
      if (!neutralRef.current) neutralRef.current = { beta, gamma };
      const dRoll = gamma - neutralRef.current.gamma;
      const dPitch = beta - neutralRef.current.beta;

      let move: Movement = "idle";
      if (Math.abs(dRoll) > DEADZONE || Math.abs(dPitch) > DEADZONE) {
        if (Math.abs(dRoll) >= Math.abs(dPitch)) {
          move = dRoll > 0 ? "strafe_right" : "strafe_left";
        } else {
          // tilt the top of the phone away from you (pitch down) → forward
          move = dPitch < 0 ? "forward" : "back";
        }
      }

      sendMove(move);
      setAtt({ roll: Math.round(dRoll), pitch: Math.round(dPitch) });
    },
    [sendMove],
  );

  const enable = useCallback(async () => {
    const D = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    try {
      if (D && typeof D.requestPermission === "function") {
        const res = await D.requestPermission();
        if (res !== "granted") {
          setNeedsPermission(true);
          return;
        }
      }
    } catch {
      setNeedsPermission(true);
      return;
    }
    neutralRef.current = null; // recalibrate to current pose
    gotEventRef.current = false;
    setNoSensor(false);
    window.addEventListener("deviceorientation", onOrient);
    setEnabled(true);
    // If nothing arrives shortly, the gyro is unavailable (insecure context or
    // no sensor) — fall back to the d-pad and explain why.
    window.setTimeout(() => {
      if (!gotEventRef.current) setNoSensor(true);
    }, 1500);
  }, [onOrient]);

  useEffect(() => {
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [onOrient]);

  // On an insecure (http) LAN origin the gyro can't work — go straight to the
  // d-pad instead of dangling a dead "Enable tilt" button. (Effect, not a state
  // initializer, so server and client first-render agree.)
  useEffect(() => {
    if (insecure) setNoSensor(true);
  }, [insecure]);

  const recenter = () => {
    neutralRef.current = null;
  };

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
  const finished = game?.phase === "finished";
  const youWon = finished && (game?.matchWinner === 2 || (!game?.matchWinner && game?.winner === 2));
  const tie = finished && !game?.matchWinner && game?.winner === 0;
  const pick = playing ? game?.p2pick : null;

  // Banner above the controller reflects the round/match state.
  let banner = "Connecting…";
  if (connected) {
    if (!game || game.phase === "lobby") banner = "Get ready — wait for Start";
    else if (game.phase === "countdown") banner = `Starting in ${game.count}…`;
    else if (game.phase === "playing")
      banner = `GO! ${Math.ceil(game.timeLeft)}s · round ${game.round}`;
    else if (game.matchWinner)
      banner = game.matchWinner === 2 ? "You win the match! 🏆" : "You lost the match";
    else banner = youWon ? "You win the round!" : tie ? "Round tied!" : "You lost the round";
  }

  const pip = (filled: boolean, color: string) => (
    <span
      className="inline-block h-2.5 w-2.5 rounded-full"
      style={{ background: filled ? color : "#3f3f46" }}
    />
  );

  return (
    <main className="flex min-h-screen touch-none select-none flex-col bg-zinc-950 p-5 text-zinc-100">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">
          🎮 Player 2 · {insecure ? "Pad" : "Tilt"}
        </h1>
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

      {/* Match pips */}
      <div className="mt-2 flex items-center justify-center gap-1.5">
        {pip((game?.m2 ?? 0) >= 1, "#8fd6a0")}
        {pip((game?.m2 ?? 0) >= 2, "#8fd6a0")}
        <span className="mx-1 text-[10px] text-zinc-600">match</span>
        {pip((game?.m1 ?? 0) >= 1, "#f5de8c")}
        {pip((game?.m1 ?? 0) >= 2, "#f5de8c")}
      </div>

      <p
        className={`mt-3 text-center text-base font-semibold ${
          playing ? "text-active" : youWon ? "text-brand" : "text-zinc-300"
        }`}
      >
        {banner}
      </p>

      {/* Grab button — lights up with the icon whenever a pickup is floating.
          ⚡⭐🛡️ help you · 🌩️🪨 hurt you. Read it, then grab or leave it. */}
      <button
        onClick={grab}
        disabled={!playing}
        className={`mt-4 grid h-20 w-full place-items-center rounded-2xl border-2 text-2xl font-bold transition-all disabled:opacity-30 ${
          pick
            ? "animate-pulse border-emerald-400 bg-emerald-500/20 text-white"
            : "border-zinc-700 bg-zinc-900 text-zinc-500"
        }`}
      >
        {pick ? (
          <span className="flex items-center gap-2 text-3xl">{pick.icon} GRAB</span>
        ) : (
          <span className="text-base text-zinc-500">grab pickups here</span>
        )}
      </button>
      <p className="mt-1 text-center text-[10px] text-zinc-600">
        ⚡⭐🛡️ grab · 🌩️🪨 avoid
      </p>

      {/* Tilt steering indicator — a ball that rolls with the phone and a
          cross that highlights the direction currently being sent. */}
      <div className="mt-5 flex flex-col items-center">
        <div className="relative h-44 w-44 overflow-hidden rounded-full border-2 border-zinc-700 bg-zinc-900">
          {/* horizon that tilts with the phone */}
          <div
            className="absolute inset-0 origin-center opacity-40"
            style={{ transform: `rotate(${-att.roll}deg) translateY(${att.pitch}px)` }}
          >
            <div className="absolute left-1/2 top-1/2 h-[2px] w-60 -translate-x-1/2 -translate-y-1/2 bg-brand" />
          </div>
          {/* direction cross */}
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center">
            <span />
            <Arrow on={active === "forward"}>▲</Arrow>
            <span />
            <Arrow on={active === "strafe_left"}>◀</Arrow>
            <span
              className={`h-3 w-3 rounded-full ${
                active === "idle" ? "bg-zinc-500" : "bg-active"
              }`}
            />
            <Arrow on={active === "strafe_right"}>▶</Arrow>
            <span />
            <Arrow on={active === "back"}>▼</Arrow>
            <span />
          </div>
        </div>
        <p className="mt-2 font-mono text-[11px] text-zinc-500">
          {active !== "idle"
            ? `${ARROWS[active]} ${active.replace("_", " ")}`
            : enabled
              ? "level · hold still to stop"
              : insecure
                ? "use the d-pad below"
                : "tilt to steer once enabled"}
        </p>
      </div>

      {/* Controls */}
      <div className="mt-auto flex flex-col gap-3 pb-[env(safe-area-inset-bottom)]">
        {/* Tilt enable/recenter — only when the gyro could actually work. */}
        {!insecure &&
          (!enabled ? (
            <button
              onClick={enable}
              className="w-full rounded-xl bg-brand px-4 py-4 text-lg font-bold text-brand-fg"
            >
              Enable tilt control
            </button>
          ) : (
            <button
              onClick={recenter}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base font-semibold text-zinc-200"
            >
              Recenter
            </button>
          ))}

        {(needsPermission || noSensor) && (
          <>
            <p className="text-center text-[11px] text-red-400">
              {needsPermission
                ? "Motion access blocked. On iOS: Settings → Safari → Motion & Orientation Access, then reload."
                : insecure
                  ? "Tilt needs an HTTPS connection — using the d-pad."
                  : "No motion sensor detected. Use the pad below."}
            </p>
            {/* No-sensor / no-permission fallback d-pad. */}
            <div className="grid grid-cols-3 grid-rows-2 gap-3 self-center">
              {PAD.map((b) => (
                <button
                  key={b.key}
                  disabled={!playing}
                  className={`${b.pos} grid h-20 w-20 place-items-center rounded-2xl border text-2xl font-bold transition-colors disabled:opacity-30 ${
                    active === b.key
                      ? "border-brand bg-brand text-brand-fg"
                      : "border-zinc-700 bg-zinc-900 text-zinc-200 active:border-brand"
                  }`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    sendMove(b.key);
                  }}
                  onPointerUp={() => sendMove("idle")}
                  onPointerLeave={() => active === b.key && sendMove("idle")}
                  onPointerCancel={() => sendMove("idle")}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <p className="mt-4 text-center text-[11px] text-zinc-600">
        Shivam2 · {insecure ? "d-pad to race" : "tilt to race"} · tap GRAB for pickups
      </p>
    </main>
  );
}

function Arrow({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`text-xl transition-colors ${on ? "text-active" : "text-zinc-700"}`}
    >
      {children}
    </span>
  );
}
