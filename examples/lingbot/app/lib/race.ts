// Game model for the Shivam2 movement race.
//
// The host page (app/duo/page.tsx) owns all state; this module is the pure
// rules layer so the host stays focused on React wiring. It covers:
//
//   • scoring per 100ms tick (movement → points)
//   • a combo multiplier that rewards sustained forward driving
//   • pickups: power-ups (grab them) and hazards (don't!) that float into a
//     player's pane and resolve on a "grab" action
//   • best-of-three match progression
//
// Nothing here touches React, the SDK, or the relay — it's data + helpers,
// unit-testable in isolation and shared by host, pane, and phone semantics.

export type Movement =
  | "idle"
  | "forward"
  | "back"
  | "strafe_left"
  | "strafe_right";

export const ROUND_SECONDS = 45;
export const ROUNDS_TO_WIN = 2; // best of three

// Base points per 100ms tick by movement. Forward = real progress and is
// worth most; strafing less; reversing least; idle nothing.
export const POINTS: Record<Movement, number> = {
  forward: 3,
  strafe_left: 2,
  strafe_right: 2,
  back: 1,
  idle: 0,
};

// Combo: every COMBO_STEP_TICKS consecutive forward ticks bumps the multiplier
// by +0.25, up to COMBO_MAX_STEPS. So ~4s of committed forward driving doubles
// your points — a reason to hold a line instead of mashing.
export const COMBO_STEP_TICKS = 10;
export const COMBO_MAX_STEPS = 4;
export function comboMultiplier(forwardStreakTicks: number): number {
  const steps = Math.min(
    COMBO_MAX_STEPS,
    Math.floor(forwardStreakTicks / COMBO_STEP_TICKS),
  );
  return 1 + steps * 0.25;
}

// ── Pickups ──────────────────────────────────────────────────────────────
// Power-ups help; hazards hurt. They share one floating slot per player, so
// under time pressure you have to READ the icon before you grab — grabbing a
// hazard is the trap.

export type PickupKind = "boost" | "bonus" | "shield" | "storm" | "rock";

export interface PickupDef {
  kind: PickupKind;
  icon: string;
  label: string;
  hazard: boolean;
  /** Relative spawn weight. */
  weight: number;
}

export const PICKUPS: Record<PickupKind, PickupDef> = {
  boost: { kind: "boost", icon: "⚡", label: "2× Boost", hazard: false, weight: 3 },
  bonus: { kind: "bonus", icon: "⭐", label: "+25", hazard: false, weight: 3 },
  shield: { kind: "shield", icon: "🛡️", label: "Shield", hazard: false, weight: 2 },
  storm: { kind: "storm", icon: "🌩️", label: "Storm", hazard: true, weight: 2 },
  rock: { kind: "rock", icon: "🪨", label: "Rockslide", hazard: true, weight: 2 },
};

const SPAWN_TABLE: PickupKind[] = Object.values(PICKUPS).flatMap((p) =>
  Array<PickupKind>(p.weight).fill(p.kind),
);
export function randomPickupKind(): PickupKind {
  return SPAWN_TABLE[Math.floor(Math.random() * SPAWN_TABLE.length)];
}

// Effect tuning.
export const BOOST_MS = 5000;
export const FROZEN_MS = 3000;
export const STORM_MS = 4000;
export const BONUS_POINTS = 30;
export const STORM_PENALTY = 15;

// Points awarded just for a clean grab, on TOP of whatever effect the pickup
// carries — so collecting power-ups is itself worth chasing, not only the buff.
export const GRAB_REWARD = 15; // ⚡ boost / 🛡️ shield
export const BLOCK_REWARD = 25; // shield absorbs an incoming hazard (good defence)

// How long a grab's floating "+15 / −15" feedback stays on screen.
export const FLASH_MS = 900;

export const PICKUP_TTL_MS = 2200; // how long a pickup stays grabbable
export const SPAWN_EVERY_MS = 2600; // spawn cadence per player

// Appended to a pane's prompt when a storm hazard lands, so the scene visibly
// turns stormy for STORM_MS (hot-swapped via set_prompt, then reverted).
export const STORM_PROMPT =
  "A sudden violent thunderstorm erupts across the scene, sheets of heavy rain hammering down as forked lightning flashes wash everything in stark blue-white light and dark clouds churn low overhead.";

export interface ActivePickup {
  kind: PickupKind;
  /** performance.now() timestamp when it spawned. */
  spawnAt: number;
}

// Per-player runtime, mutated in place by the host's game loop.
export interface PlayerRT {
  forwardStreak: number;
  boostUntil: number;
  frozenUntil: number;
  stormUntil: number;
  shield: boolean;
  pickup: ActivePickup | null;
  /** Most recent grab feedback, for the floating "+15 / −15" popup. */
  flash: { text: string; hazard: boolean; at: number } | null;
}

export function makePlayerRT(): PlayerRT {
  return {
    forwardStreak: 0,
    boostUntil: 0,
    frozenUntil: 0,
    stormUntil: 0,
    shield: false,
    pickup: null,
    flash: null,
  };
}

// Score gained this tick. Mutates rt: expires a stale pickup and advances /
// resets the forward streak. Returns 0 while frozen.
export function tickGain(rt: PlayerRT, move: Movement, now: number): number {
  if (rt.pickup && now - rt.pickup.spawnAt > PICKUP_TTL_MS) rt.pickup = null;
  if (now < rt.frozenUntil) {
    rt.forwardStreak = 0;
    return 0;
  }
  if (move === "forward") rt.forwardStreak += 1;
  else rt.forwardStreak = 0;
  const base = POINTS[move];
  if (base === 0) return 0;
  const mult = comboMultiplier(rt.forwardStreak) * (now < rt.boostUntil ? 2 : 1);
  return Math.round(base * mult);
}

export type GrabOutcome =
  | "boost"
  | "bonus"
  | "shield"
  | "blocked" // a shield ate an incoming hazard
  | "storm"
  | "rock";

// Resolve a grab. Mutates rt (effect + flash feedback) and returns what
// happened plus the score delta, leaving the caller to apply the score and
// play the matching sound.
export function applyGrab(
  rt: PlayerRT,
  kind: PickupKind,
  now: number,
): { outcome: GrabOutcome; scoreDelta: number } {
  const def = PICKUPS[kind];
  let outcome: GrabOutcome;
  let scoreDelta = 0;

  if (!def.hazard) {
    if (kind === "boost") {
      rt.boostUntil = now + BOOST_MS;
      outcome = "boost";
      scoreDelta = GRAB_REWARD;
    } else if (kind === "bonus") {
      outcome = "bonus";
      scoreDelta = BONUS_POINTS;
    } else {
      rt.shield = true;
      outcome = "shield";
      scoreDelta = GRAB_REWARD;
    }
  } else if (rt.shield) {
    rt.shield = false; // shield absorbs the hazard
    outcome = "blocked";
    scoreDelta = BLOCK_REWARD;
  } else if (kind === "storm") {
    rt.stormUntil = now + STORM_MS;
    outcome = "storm";
    scoreDelta = -STORM_PENALTY;
  } else {
    rt.frozenUntil = now + FROZEN_MS;
    outcome = "rock";
    scoreDelta = 0;
  }

  rt.flash = { text: flashText(outcome, scoreDelta), hazard: def.hazard, at: now };
  return { outcome, scoreDelta };
}

function flashText(outcome: GrabOutcome, delta: number): string {
  switch (outcome) {
    case "boost":
      return `⚡ +${delta}`;
    case "bonus":
      return `⭐ +${delta}`;
    case "shield":
      return `🛡️ +${delta}`;
    case "blocked":
      return `🛡️ Blocked +${delta}`;
    case "storm":
      return `🌩️ ${delta}`; // delta is negative → "🌩️ -15"
    case "rock":
      return "🪨 Frozen!";
  }
}

// A render-friendly snapshot of a player's effects for the HUD.
export interface RaceFX {
  pickup: { icon: string; label: string; hazard: boolean; frac: number } | null;
  boost: boolean;
  shield: boolean;
  frozen: boolean;
  storm: boolean;
  multiplier: number;
  flash: { text: string; hazard: boolean } | null;
}

export const EMPTY_FX: RaceFX = {
  pickup: null,
  boost: false,
  shield: false,
  frozen: false,
  storm: false,
  multiplier: 1,
  flash: null,
};

export function snapshotFX(rt: PlayerRT, now: number): RaceFX {
  return {
    pickup: rt.pickup
      ? {
          icon: PICKUPS[rt.pickup.kind].icon,
          label: PICKUPS[rt.pickup.kind].label,
          hazard: PICKUPS[rt.pickup.kind].hazard,
          frac: Math.max(0, 1 - (now - rt.pickup.spawnAt) / PICKUP_TTL_MS),
        }
      : null,
    boost: now < rt.boostUntil,
    shield: rt.shield,
    frozen: now < rt.frozenUntil,
    storm: now < rt.stormUntil,
    multiplier: comboMultiplier(rt.forwardStreak) * (now < rt.boostUntil ? 2 : 1),
    flash:
      rt.flash && now - rt.flash.at < FLASH_MS
        ? { text: rt.flash.text, hazard: rt.flash.hazard }
        : null,
  };
}
