"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { LingbotProvider } from "@reactor-models/lingbot";
import { SCENES } from "../lib/scenes";
import { FlyStage } from "../components/FlyStage";
import { FlightAudio } from "../components/FlightAudio";

// ── Tilt-to-Fly · host (big screen) ─────────────────────────────────────
// One Lingbot session, full-bleed video. A phone scans the QR, opens /tilt,
// and its gyroscope flies the scene in real time. The host just ferries the
// phone's relayed flight commands into the session via FlyStage.
//
// Reuses the exact relay + QR + LAN-IP plumbing built for Shivam2 — the only
// new idea is the input *source* (a phone's motion sensors instead of a pad).

async function fetchToken(): Promise<string> {
  const r = await fetch("/api/reactor/token");
  if (!r.ok) throw new Error(`Token fetch failed: ${r.status}`);
  const { jwt } = (await r.json()) as { jwt: string };
  return jwt;
}

export default function FlyPage() {
  const [room, setRoom] = useState<string | null>(null);
  const [lanIp, setLanIp] = useState<string | null>(null);
  const [sceneId, setSceneId] = useState(SCENES[0].id); // Dragon Flight
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const bus = useMemo(() => new EventTarget(), []);

  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];

  useEffect(() => {
    setRoom(Math.random().toString(36).slice(2, 6).toUpperCase());
    fetch("/api/lan")
      .then((r) => r.json())
      .then((d: { ip: string }) => setLanIp(d.ip))
      .catch(() => setLanIp("localhost"));
  }, []);

  useEffect(() => {
    if (!room) return;
    const ws = new WebSocket(`ws://${window.location.hostname}:3001`);
    wsRef.current = ws;
    ws.onopen = () =>
      ws.send(JSON.stringify({ type: "join", room, role: "host" }));
    ws.onmessage = (e) => {
      let m: {
        type?: string;
        count?: number;
        move?: string;
        lookH?: string;
        lookV?: string;
        rot?: number;
        fire?: boolean;
      };
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.type === "input") {
        bus.dispatchEvent(new CustomEvent("tilt", { detail: m }));
      } else if (m.type === "peer" && typeof m.count === "number") {
        setConnected(m.count > 0);
      }
    };
    return () => ws.close();
  }, [room, bus]);

  const joinUrl =
    room && lanIp ? `http://${lanIp}:3000/tilt?room=${room}` : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/40 px-4 py-3 lg:px-6">
        <div className="flex items-baseline gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            🪄 Tilt-to-Fly
          </h1>
          <span className="hidden text-[11px] uppercase tracking-wider text-zinc-500 sm:inline">
            Scan · then tilt your phone to fly the world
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
        <section className="relative flex-1">
          <LingbotProvider
            key={`fly-${scene.id}`}
            getJwt={fetchToken}
            connectOptions={{ autoConnect: true }}
          >
            <FlyStage scene={scene} inputBus={bus} />
          </LingbotProvider>

          {!connected && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
              <div className="rounded-full border border-zinc-700 bg-black/80 px-4 py-2 text-center text-xs font-medium text-zinc-200 backdrop-blur sm:text-sm">
                📱 Scan the QR with a phone (same Wi-Fi) — then tilt to fly
              </div>
            </div>
          )}
        </section>

        <aside className="flex w-full flex-col gap-4 lg:w-72 lg:shrink-0">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">
              Scan to fly
            </label>
            <div className="mt-3 grid place-items-center rounded-md bg-white p-3">
              {joinUrl ? (
                <QRCodeSVG value={joinUrl} size={180} />
              ) : (
                <div className="h-[180px] w-[180px] animate-pulse rounded bg-zinc-200" />
              )}
            </div>
            <p className="mt-3 text-center font-mono text-sm text-zinc-200">
              Room {room ?? "····"}
            </p>
            <p className="mt-2 text-center text-[11px]">
              {connected ? (
                <span className="text-active">● Pilot connected</span>
              ) : (
                <span className="text-zinc-500">waiting for a pilot…</span>
              )}
            </p>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">
              Sound
            </label>
            <p className="mb-2 mt-1 text-[11px] leading-snug text-zinc-500">
              Procedural wind + wingbeats that react to the flight (Lingbot
              video is silent — this is synthesized live).
            </p>
            <FlightAudio inputBus={bus} />
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500">
              Scene
            </label>
            <select
              value={sceneId}
              onChange={(e) => setSceneId(e.target.value)}
              className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-200"
            >
              {SCENES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="mt-2 text-[11px] leading-snug text-zinc-500">
              <b>Roll</b> the phone to bank/turn · <b>pull back / push
              forward</b> to climb/dive · it auto-flies forward. Tap{" "}
              <b>Recenter</b> on the phone if the steering feels off.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
