// Tiny room-based WebSocket relay for "Shivam2" split-screen multiplayer.
//
// Lingbot has no multiplayer surface of its own — one session renders one
// steerable character from one command stream. So we don't try to make the
// model multiplayer. Instead the HOST browser runs two independent Lingbot
// sessions side-by-side, and this relay simply ferries a phone's WASD presses
// to the host, which applies them to the second session.
//
//   phone  ──ws──▶  relay (this file, :3001)  ──ws──▶  host (/duo)
//
// Rooms are ephemeral and in-memory: a 4-char code groups one host with its
// controllers. No persistence, no auth — it's a same-Wi-Fi demo relay.
//
// Run:  node server/relay.mjs   (binds 0.0.0.0:3001 so phones on the LAN
// can reach it via the host machine's IP).

import { WebSocketServer } from "ws";

const PORT = Number(process.env.RELAY_PORT) || 3001;
const wss = new WebSocketServer({ host: "0.0.0.0", port: PORT });

/** room code -> { host: ws | null, controllers: Set<ws> } */
const rooms = new Map();

function getRoom(code) {
  let r = rooms.get(code);
  if (!r) {
    r = { host: null, controllers: new Set() };
    rooms.set(code, r);
  }
  return r;
}

function send(ws, obj) {
  if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}

wss.on("connection", (ws) => {
  ws.room = null;
  ws.role = null;

  ws.on("message", (buf) => {
    let m;
    try {
      m = JSON.parse(buf.toString());
    } catch {
      return;
    }

    if (m.type === "join" && typeof m.room === "string") {
      ws.room = m.room.toUpperCase();
      ws.role = m.role === "host" ? "host" : "controller";
      const r = getRoom(ws.room);
      if (ws.role === "host") {
        r.host = ws;
        // Tell the host how many controllers are already waiting.
        send(ws, { type: "peer", state: "joined", count: r.controllers.size });
      } else {
        r.controllers.add(ws);
        send(ws, { type: "joined", hostPresent: !!r.host });
        send(r.host, {
          type: "peer",
          state: "joined",
          count: r.controllers.size,
        });
      }
      return;
    }

    // Controller input → forward verbatim to that room's host.
    if (m.type === "input" && ws.role === "controller") {
      const r = rooms.get(ws.room);
      if (r) send(r.host, m);
      return;
    }

    // Any other host message (e.g. live game state / scores) → broadcast
    // to every controller in the room so phones can show their score.
    if (ws.role === "host") {
      const r = rooms.get(ws.room);
      if (r) for (const c of r.controllers) send(c, m);
    }
  });

  ws.on("close", () => {
    const r = ws.room && rooms.get(ws.room);
    if (!r) return;
    if (ws.role === "host") {
      r.host = null;
    } else {
      r.controllers.delete(ws);
      send(r.host, { type: "peer", state: "left", count: r.controllers.size });
    }
    if (!r.host && r.controllers.size === 0) rooms.delete(ws.room);
  });
});

console.log(`[relay] listening on ws://0.0.0.0:${PORT}`);
