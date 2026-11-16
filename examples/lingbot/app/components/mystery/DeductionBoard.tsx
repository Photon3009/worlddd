"use client";

import {
  ACCENTS,
  alibiFor,
  type MysteryCase,
} from "../../lib/mystery";

// The case-cracking visual: one row per suspect, answering the single
// question that solves everything — "Where were you at 11:40, when the
// reactor was sabotaged?"
//
// As you collect alibi clues across loops, each row fills in:
//   • a confirmed alibi  → ✓ CLEARED (green), they couldn't have done it
//   • a broken/fake alibi → ✗ NO ALIBI (red), your prime suspect
//   • not yet known       → ?  (dim), keep digging
//
// When all five alibis are in, exactly one suspect is left uncleared. The
// answer becomes impossible to miss — which is the whole point.

export function DeductionBoard({
  caseData,
  discovered,
}: {
  caseData: MysteryCase;
  discovered: Set<string>;
}) {
  const knownAlibis = caseData.hosts.filter((h) => {
    const c = alibiFor(caseData, h.id);
    return c && discovered.has(c.id);
  }).length;
  const complete = knownAlibis === caseData.hosts.length;

  return (
    <div className="mys-panel rounded-xl p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
          Deduction Board
        </span>
        <span className="font-mono text-[11px] text-zinc-400">
          {knownAlibis}/{caseData.hosts.length} alibis
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-zinc-500">
        Sabotage at <span className="text-zinc-300">{caseData.sabotage.time}</span> ·{" "}
        {caseData.sabotage.place}. Who has no alibi for that minute?
      </p>

      <div className="mt-3 space-y-1.5">
        {caseData.hosts.map((h) => {
          const a = ACCENTS[h.accent];
          const clue = alibiFor(caseData, h.id);
          const known = clue && discovered.has(clue.id);
          const cleared = known && clue!.clears === true;
          const suspect = known && clue!.clears === false;

          return (
            <div
              key={h.id}
              className={`flex items-center gap-2 rounded-md border px-2.5 py-2 transition-all ${
                suspect
                  ? "border-rose-500/70 bg-rose-500/10 shadow-[0_0_24px_-8px_rgba(244,63,94,0.9)]"
                  : cleared
                    ? "border-zinc-800 bg-zinc-950/50"
                    : "border-dashed border-zinc-800 bg-zinc-950/30"
              }`}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-zinc-700 bg-zinc-950 text-base">
                {h.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className={`truncate text-xs font-semibold ${a.text}`}>
                  {h.crewName}
                </div>
                <div className="truncate text-[10px] text-zinc-500">
                  {known ? clue!.whereabouts : "whereabouts unknown"}
                </div>
              </div>
              {suspect ? (
                <span className="mys-pulse shrink-0 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  ✗ No alibi
                </span>
              ) : cleared ? (
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  ✓ Cleared
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  ? Unknown
                </span>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] leading-snug text-zinc-500">
        {complete
          ? "Every alibi is in. The crew member still standing without one is your saboteur."
          : "Inhabit different hosts to gather the remaining alibis — no one can see them all."}
      </p>
    </div>
  );
}
