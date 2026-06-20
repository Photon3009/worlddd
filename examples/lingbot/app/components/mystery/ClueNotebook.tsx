"use client";

import { type Clue, type MysteryCase, findHost } from "../../lib/mystery";

// The Weaver's notebook. Clues you've perceived (across every loop) read in
// full; clues still locked show as redacted ▮▮▮ entries so you always feel
// how much truth is still out there. Each clue you HAVE shows which hosts
// could perceive it and why — that "why" is the asymmetry the whole game
// turns on ("I heard the argument, but as the Engineer I'm deaf...").

export function ClueNotebook({
  caseData,
  discovered,
  currentHostId,
  title = "Weaver's Notebook",
}: {
  caseData: MysteryCase;
  /** Ids of clues perceived so far (persists across loops). */
  discovered: Set<string>;
  /** Optional — highlights clues the inhabited host can perceive this loop. */
  currentHostId?: string | null;
  title?: string;
}) {
  const total = caseData.clues.length;
  const found = caseData.clues.filter((c) => discovered.has(c.id)).length;

  return (
    <div className="flex min-h-0 flex-col rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
          {title}
        </span>
        <span className="font-mono text-[11px] text-zinc-400">
          {found}/{total} clues
        </span>
      </div>

      <div className="mt-2 flex-1 space-y-2 overflow-y-auto pr-1">
        {caseData.clues.map((clue) =>
          discovered.has(clue.id) ? (
            <FoundClue
              key={clue.id}
              clue={clue}
              caseData={caseData}
              live={!!currentHostId && clue.perceivableBy.includes(currentHostId)}
            />
          ) : (
            <LockedClue key={clue.id} clue={clue} />
          ),
        )}
      </div>
    </div>
  );
}

function FoundClue({
  clue,
  caseData,
  live,
}: {
  clue: Clue;
  caseData: MysteryCase;
  live: boolean;
}) {
  const perceivers = clue.perceivableBy
    .map((id) => findHost(caseData, id)?.icon ?? "")
    .join(" ");

  return (
    <div
      className={`rounded-md border p-2 ${
        live
          ? "border-emerald-500/50 bg-emerald-500/10"
          : "border-zinc-800 bg-zinc-950/50"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] text-zinc-500">{clue.storyTime}</span>
        <span className="text-xs font-semibold text-zinc-100">{clue.title}</span>
        <span className="ml-auto text-[11px]" title="Perceivable by">
          {perceivers}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-zinc-300">{clue.detail}</p>
      <p className="mt-1 text-[10px] leading-snug text-zinc-500">
        <span className="text-zinc-400">{clue.location}</span> · {clue.reason}
      </p>
    </div>
  );
}

function LockedClue({ clue }: { clue: Clue }) {
  return (
    <div className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/30 p-2 opacity-70">
      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] text-zinc-600">{clue.storyTime}</span>
        <span className="select-none font-mono text-xs tracking-tight text-zinc-600">
          ▮▮▮▮ ▮▮▮▮▮▮ ▮▮▮
        </span>
        <span className="ml-auto text-[10px] text-zinc-600">🔒</span>
      </div>
      <p className="mt-1 select-none font-mono text-[11px] text-zinc-700">
        ▮▮▮▮▮▮▮▮ ▮▮▮▮ ▮▮▮▮▮▮▮▮▮ ▮▮ ▮▮▮▮▮▮.
      </p>
    </div>
  );
}
