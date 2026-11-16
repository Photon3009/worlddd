"use client";

import { findRoom, type MysteryCase } from "../../lib/mystery";

// "What happened, and where." Sets the world BEFORE the player dives: the
// rooms of the station, and the night's public timeline of activity leading
// into the sabotage. These beats look innocent (a stress-test, a checkup, an
// alarm) — the clues you gather across loops reveal what they really were.

export function StationBriefing({ caseData }: { caseData: MysteryCase }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {/* The world */}
      <div className="mys-panel rounded-xl p-4">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          The Station · {caseData.rooms.length} sectors
        </div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {caseData.rooms.map((room) => (
            <div
              key={room.id}
              className="rounded-md border border-zinc-800 bg-zinc-950/50 p-2"
              title={room.description}
            >
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-zinc-200">
                <span>{room.icon}</span>
                {room.name}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-zinc-500">
                {room.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* The night */}
      <div className="mys-panel rounded-xl p-4">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          That Night · 11:00 PM → midnight
        </div>
        <ol className="mt-2 space-y-1.5">
          {caseData.timeline.map((beat, i) => {
            const room = findRoom(caseData, beat.roomId);
            const isSabotage = beat.summary.includes("sabotage");
            return (
              <li key={i} className="flex gap-2 text-[11px] leading-snug">
                <span
                  className={`shrink-0 font-mono ${
                    isSabotage ? "text-rose-400" : "text-zinc-500"
                  }`}
                >
                  {beat.time}
                </span>
                <span className="shrink-0" title={room?.name}>
                  {room?.icon}
                </span>
                <span className={isSabotage ? "text-rose-300" : "text-zinc-300"}>
                  {beat.summary}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
