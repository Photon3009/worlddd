"use client";

import { minutesToStoryClock } from "../../lib/mystery";

// The ticking clock that drives the whole experience. Purely
// presentational — the parent (/mystery page) owns the single interval and
// the elapsed/total seconds, so clue reveals and the timer stay in lockstep.
//
// Shows two readings:
//   • the in-story clock (11:00 PM → midnight), the fiction the player feels
//   • the real seconds left in this loop, the pressure they actually race
//
// The bar reddens and the clock pulses as midnight closes in.

export function LoopTimer({
  elapsed,
  total,
  loopMinutes,
}: {
  /** Real seconds elapsed in this loop. */
  elapsed: number;
  /** Real seconds the loop lasts. */
  total: number;
  /** In-story minutes the loop spans (60 = 11:00 PM → midnight). */
  loopMinutes: number;
}) {
  const remaining = Math.max(0, total - elapsed);
  const frac = total > 0 ? Math.min(1, elapsed / total) : 0;
  const storyMin = frac * loopMinutes;
  const clock = minutesToStoryClock(storyMin);

  const mm = Math.floor(remaining / 60);
  const ss = Math.floor(remaining % 60);

  const danger = frac > 0.8;
  const warn = frac > 0.6;

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
          Loop clock
        </span>
        <span className="font-mono text-[11px] text-zinc-400">
          {mm}:{String(ss).padStart(2, "0")} left
        </span>
      </div>

      <div
        className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
          danger ? "animate-pulse text-rose-400" : warn ? "text-amber-300" : "text-zinc-100"
        }`}
      >
        {clock}
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-linear ${
            danger ? "bg-rose-500" : warn ? "bg-amber-400" : "bg-emerald-400"
          }`}
          style={{ width: `${frac * 100}%` }}
        />
      </div>

      <p className="mt-1.5 text-[10px] leading-snug text-zinc-600">
        {danger
          ? "Alarms blaring — the reactor is about to blow."
          : "At midnight the reactor breaches and the loop resets."}
      </p>
    </div>
  );
}
