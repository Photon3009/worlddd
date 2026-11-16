"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ── Tilt-to-Fly · phone controller ──────────────────────────────────────
// Reads the device gyroscope (DeviceOrientation API) and relays flight
// commands to the /fly host. Holds NO Lingbot session — it's a flight stick.
//
// Mapping (calibrated to wherever you're holding the phone when you tap
// Enable / Recenter):
//   roll left/right  → bank/turn (lookH) + rotation speed scales with tilt
//   pull back / push → climb / dive (lookV)
//   auto-forward while "flying" (toggle to hover)
//
// iOS 13+ requires DeviceOrientationEvent.requestPermission() from a tap —
// hence the Enable button. Desktops without motion sensors get button fallback.

type Movement = "idle" | "forward" | "back";
type LookH = "idle" | "left" | "right";
type LookV = "idle" | "up" | "down";

const DEADZONE = 12; // degrees of tilt ignored around neutral
const MAX_TILT = 45; // degrees mapped to full rotation speed

interface FlightCmd {
  move: Movement;
  lookH: LookH;
  lookV: LookV;
  rot: number;
}

export default function TiltPage() {
  const [room, setRoom] = useState("");
  const [connected, setConnected] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [flying, setFlying] = useState(true);
  const [att, setAtt] = useState({ roll: 0, pitch: 0, h: "idle", v: "idle" });

  const wsRef = useRef<WebSocket | null>(null);
  const neutralRef = useRef<{ beta: number; gamma: number } | null>(null);
  const flyingRef = useRef(true);
  flyingRef.current = flying;
  const lastRef = useRef<FlightCmd>({
    move: "idle",
    lookH: "idle",
    lookV: "idle",
    rot: 0,
  });

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setRoom((p.get("room") ?? "").toUpperCase());
  }, []);

  useEffect(() => {
    if (!room) return;
    const ws = new WebSocket(`ws://${window.location.hostname}:3001`);
    wsRef.current = ws;
    ws.onopen = () =>
      ws.send(JSON.stringify({ type: "join", room, role: "controller" }));
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data) as { type?: string };
        if (m.type === "joined") setConnected(true);
      } catch {
        /* ignore */
      }
    };
    ws.onclose = () => setConnected(false);
    return () => ws.close();
  }, [room]);

  const send = useCallback(
    (cmd: FlightCmd) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input", room, ...cmd }));
      }
    },
    [room],
  );

  // Push a command only when something meaningful changed (keeps the wire
  // quiet; the model reads at chunk boundaries anyway).
  const maybeSend = useCallback(
    (cmd: FlightCmd) => {
      const p = lastRef.current;
      if (
        cmd.move !== p.move ||
        cmd.lookH !== p.lookH ||
        cmd.lookV !== p.lookV ||
        Math.abs(cmd.rot - p.rot) > 2
      ) {
        lastRef.current = cmd;
        send(cmd);
      }
    },
    [send],
  );

  const onOrient = useCallback(
    (e: DeviceOrientationEvent) => {
      const beta = e.beta ?? 0; // front-back pitch
      const gamma = e.gamma ?? 0; // left-right roll
      if (!neutralRef.current) neutralRef.current = { beta, gamma };
      const dRoll = gamma - neutralRef.current.gamma;
      const dPitch = beta - neutralRef.current.beta;

      let lookH: LookH = "idle";
      if (dRoll > DEADZONE) lookH = "right";
      else if (dRoll < -DEADZONE) lookH = "left";

      // Pull the phone back toward you (pitch up) → climb; push away → dive.
      let lookV: LookV = "idle";
      if (dPitch > DEADZONE) lookV = "up";
      else if (dPitch < -DEADZONE) lookV = "down";

      const rot = Math.round(
        (Math.max(0, Math.abs(dRoll) - DEADZONE) / (MAX_TILT - DEADZONE)) * 30,
      );
      const move: Movement = flyingRef.current ? "forward" : "idle";

      maybeSend({ move, lookH, lookV, rot: Math.min(30, rot) });
      setAtt({ roll: Math.round(dRoll), pitch: Math.round(dPitch), h: lookH, v: lookV });
    },
    [maybeSend],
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
    window.addEventListener("deviceorientation", onOrient);
    setEnabled(true);
  }, [onOrient]);

  useEffect(() => {
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [onOrient]);

  const recenter = () => {
    neutralRef.current = null;
  };

  // Desktop / no-sensor fallback: nudge a command directly.
  const nudge = (partial: Partial<FlightCmd>) =>
    maybeSend({ ...lastRef.current, move: flyingRef.current ? "forward" : "idle", ...partial });

  // Breathe fire — a one-shot relay command (rides the same "input" channel
  // the relay forwards to the host). The host swaps the prompt to make fire
  // erupt from the dragon's mouth, then reverts. No motion permission needed.
  const fire = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "input", room, fire: true }));
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(40);
      }
    }
  }, [room]);

  if (!room) {
    return (
      <main className="grid min-h-screen place-items-center bg-zinc-950 p-6 text-center text-zinc-300">
        <p>
          No room code. Scan the QR on the host screen, or open{" "}
          <code className="text-brand">/tilt?room=CODE</code>.
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen touch-none select-none flex-col bg-zinc-950 p-5 text-zinc-100">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">🪄 Flight stick</h1>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            connected ? "bg-active/20 text-active" : "bg-zinc-800 text-zinc-400"
          }`}
        >
          {connected ? `● Room ${room}` : "connecting…"}
        </span>
      </div>

      {/* Attitude indicator — a horizon that rolls + pitches with the phone. */}
      <div className="relative mx-auto mt-6 h-56 w-56 overflow-hidden rounded-full border-2 border-zinc-700 bg-gradient-to-b from-sky-900 to-zinc-900">
        <div
          className="absolute inset-0 origin-center"
          style={{
            transform: `rotate(${-att.roll}deg) translateY(${att.pitch * 1.5}px)`,
          }}
        >
          <div className="absolute left-1/2 top-1/2 h-[2px] w-72 -translate-x-1/2 -translate-y-1/2 bg-brand" />
          <div className="absolute left-1/2 top-1/2 h-72 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-brand/30" />
        </div>
        <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        <div className="absolute inset-x-0 bottom-3 text-center font-mono text-[10px] text-zinc-400">
          roll {att.roll}° · pitch {att.pitch}°
        </div>
      </div>

      <p className="mt-4 text-center text-sm text-zinc-400">
        {enabled
          ? `turn ${att.h === "idle" ? "—" : att.h} · pitch ${att.v === "idle" ? "—" : att.v}`
          : "Tap Enable, hold the phone how you like, then tilt to fly."}
      </p>

      {/* Controls */}
      <div className="mt-auto flex flex-col gap-3 pb-[env(safe-area-inset-bottom)]">
        {/* Breathe fire — usable any time the phone is connected. */}
        <button
          onClick={fire}
          disabled={!connected}
          className="w-full rounded-xl bg-gradient-to-b from-orange-500 to-red-600 px-4 py-4 text-lg font-bold text-white shadow-lg shadow-red-900/40 transition-transform active:scale-95 disabled:opacity-40"
        >
          🔥 Breathe fire
        </button>

        {!enabled ? (
          <button
            onClick={enable}
            className="w-full rounded-xl bg-brand px-4 py-4 text-lg font-bold text-brand-fg"
          >
            Enable motion control
          </button>
        ) : (
          <div className="flex gap-3">
            <button
              onClick={() => setFlying((f) => !f)}
              className={`flex-1 rounded-xl px-4 py-3 text-base font-bold ${
                flying
                  ? "bg-active/20 text-active"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              {flying ? "✈ Flying" : "● Hover"}
            </button>
            <button
              onClick={recenter}
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base font-semibold text-zinc-200"
            >
              Recenter
            </button>
          </div>
        )}

        {needsPermission && (
          <p className="text-center text-[11px] text-red-400">
            Motion access blocked. On iOS: Settings → Safari → Motion &
            Orientation Access, then reload.
          </p>
        )}

        {/* No-sensor fallback (desktop testing). */}
        {needsPermission && (
          <div className="grid grid-cols-4 gap-2">
            <button
              className="rounded-lg border border-zinc-700 bg-zinc-900 py-3"
              onPointerDown={() => nudge({ lookH: "left", rot: 18 })}
              onPointerUp={() => nudge({ lookH: "idle", rot: 0 })}
            >
              ↰
            </button>
            <button
              className="rounded-lg border border-zinc-700 bg-zinc-900 py-3"
              onPointerDown={() => nudge({ lookV: "up" })}
              onPointerUp={() => nudge({ lookV: "idle" })}
            >
              ↑
            </button>
            <button
              className="rounded-lg border border-zinc-700 bg-zinc-900 py-3"
              onPointerDown={() => nudge({ lookV: "down" })}
              onPointerUp={() => nudge({ lookV: "idle" })}
            >
              ↓
            </button>
            <button
              className="rounded-lg border border-zinc-700 bg-zinc-900 py-3"
              onPointerDown={() => nudge({ lookH: "right", rot: 18 })}
              onPointerUp={() => nudge({ lookH: "idle", rot: 0 })}
            >
              ↱
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
