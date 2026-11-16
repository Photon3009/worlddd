"use client";

import { ACCENTS, MODEL_LABELS, type MysteryHost } from "../../lib/mystery";
import { Avatar } from "./Avatar";

// A single crew member, rendered two ways:
//   • "tile"    — the big selectable card in the Construct lobby grid
//   • "compact" — the slim HUD badge shown while you're inhabiting a host
//
// Every host leads with its ADVANTAGE and its BLIND SPOT, because the blind
// spot is the whole game: it's the reason you'll have to come back as
// someone else. The model chip names which Reactor model drives the host.

export function HostCard({
  host,
  variant = "tile",
  selected = false,
  onSelect,
}: {
  host: MysteryHost;
  variant?: "tile" | "compact";
  selected?: boolean;
  onSelect?: (id: string) => void;
}) {
  const a = ACCENTS[host.accent];

  if (variant === "compact") {
    return (
      <div className={`rounded-lg border ${a.border} ${a.bg} p-3`}>
        <div className="flex items-center gap-2">
          <Avatar
            host={host}
            className="h-8 w-8 shrink-0 rounded-full ring-1 ring-zinc-700"
            emojiClass="text-sm"
          />
          <span className={`text-sm font-semibold ${a.text}`}>{host.crewName}</span>
          <span className="text-[10px] text-zinc-500">
            {host.icon} {host.shortName}
          </span>
          <span className="ml-auto rounded-full border border-zinc-700 bg-zinc-950/60 px-2 py-0.5 text-[9px] uppercase tracking-wider text-zinc-400">
            {MODEL_LABELS[host.model]}
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-zinc-300">
          <span className="text-emerald-400">▲ Edge </span>
          {host.advantage}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-zinc-400">
          <span className="text-rose-400">▼ Blind </span>
          {host.blindSpot}
        </p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect?.(host.id)}
      aria-pressed={selected}
      className={`group relative flex flex-col overflow-hidden rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-1 ${
        selected
          ? `${a.border} ${a.bg} ring-2 ${a.ring}`
          : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-600 hover:bg-zinc-900/70"
      }`}
    >
      {/* accent light bar — glows brighter on hover / when selected */}
      <span
        className={`absolute inset-x-0 top-0 h-[2px] ${a.dot} transition-opacity ${
          selected ? "opacity-90" : "opacity-30 group-hover:opacity-70"
        }`}
      />
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <Avatar
            host={host}
            className={`h-14 w-14 rounded-full ring-2 ${
              selected ? a.ring : "ring-zinc-700"
            }`}
            emojiClass="text-2xl"
          />
          <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-zinc-800 bg-zinc-950 text-xs">
            {host.icon}
          </span>
        </div>
        <div className="min-w-0">
          <div className={`truncate text-sm font-semibold ${selected ? a.text : "text-zinc-100"}`}>
            {host.crewName}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">
            {host.name} · {MODEL_LABELS[host.model]}
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        <p className="text-[11px] leading-snug text-zinc-300">
          <span className="font-semibold text-emerald-400">Advantage · </span>
          {host.advantage}
        </p>
        <p className="text-[11px] leading-snug text-zinc-400">
          <span className="font-semibold text-rose-400">Blind spot · </span>
          {host.blindSpot}
        </p>
      </div>
    </button>
  );
}
