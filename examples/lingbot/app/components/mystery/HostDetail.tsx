"use client";

import {
  ACCENTS,
  MODEL_LABELS,
  findRoom,
  type MysteryCase,
  type MysteryHost,
} from "../../lib/mystery";
import { Avatar } from "./Avatar";

// Shown in the lobby the moment you pick a suspect — BEFORE you dive. It
// answers "what can this person actually do, where can they go, and what
// will living their hour let me figure out?" That's how you plan which host
// to inhabit next to fill the gap in the timeline.

export function HostDetail({
  host,
  caseData,
}: {
  host: MysteryHost;
  caseData: MysteryCase;
}) {
  const a = ACCENTS[host.accent];
  const start = findRoom(caseData, host.startRoom);

  return (
    <div className={`rounded-xl border ${a.border} ${a.bg} p-4`}>
      <div className="flex items-start gap-3">
        <Avatar
          host={host}
          className={`h-16 w-16 shrink-0 rounded-full ring-2 ${a.ring}`}
          emojiClass="text-3xl"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-lg">{host.icon}</span>
            <span className={`text-base font-semibold ${a.text}`}>
              {host.crewName}
            </span>
            <span className="rounded-full border border-zinc-700 bg-zinc-950/60 px-2 py-0.5 text-[9px] uppercase tracking-wider text-zinc-400">
              {MODEL_LABELS[host.model]}
            </span>
          </div>
          <div className="text-[11px] uppercase tracking-wider text-zinc-500">
            {host.name}
          </div>
          <p className="mt-1.5 text-[12px] leading-snug text-zinc-300">
            {host.investigationHint}
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-emerald-800/40 bg-emerald-950/20 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-emerald-400">
            ▲ Advantage
          </div>
          <p className="mt-1 text-[11px] leading-snug text-zinc-300">
            {host.advantage}
          </p>
        </div>
        <div className="rounded-lg border border-rose-800/40 bg-rose-950/20 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-rose-400">
            ▼ Blind spot
          </div>
          <p className="mt-1 text-[11px] leading-snug text-zinc-300">
            {host.blindSpot}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          Where you can go{start ? ` · spawns in ${start.icon} ${start.name}` : ""}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {host.accessibleRooms.map((rid) => {
            const room = findRoom(caseData, rid);
            if (!room) return null;
            const isStart = rid === host.startRoom;
            return (
              <span
                key={rid}
                className={`rounded-full border px-2 py-0.5 text-[11px] ${
                  isStart
                    ? `${a.border} ${a.text}`
                    : "border-zinc-700 text-zinc-300"
                }`}
                title={room.description}
              >
                {room.icon} {room.name}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
