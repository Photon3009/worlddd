// VJ intensity ladder — the prompt side of "Lingbot VJ".
//
// Where `dynamic-events.ts` is a flat list of world events a human
// clicks, this is an ORDERED ladder of intensity levels that the
// VJController climbs and descends automatically based on the music's
// energy. Level 0 is the calmest, the last level is the most intense.
//
// Each entry follows the exact same authoring rules as the world
// events (see dynamic-events.ts): ONE sentence, describing ATMOSPHERE
// (light / colour / motion / energy) rather than the subject, written
// in the present continuous so it composes onto ANY starting scene
// without fighting the base prompt. The VJController appends the
// active level's sentence to the captured base prompt and hot-swaps
// it mid-stream via `set_prompt`, exactly like DynamicEvents does —
// only the trigger is the song's loudness, not a click.

export interface VJLevel {
  /** 0-based rung on the ladder. 0 = calmest. */
  level: number;
  label: string;
  /** Sentence appended to the base prompt while this level is active. */
  text: string;
}

// Four rungs: still → groove → build → drop. Tuned so consecutive
// levels read as a smooth escalation of the same scene rather than
// four unrelated worlds — the camera framing and subject set by the
// base prompt stay intact; only the atmosphere intensifies.
export const VJ_LEVELS: ReadonlyArray<VJLevel> = [
  {
    level: 0,
    label: "Still",
    text: "The air hangs still and hushed, soft muted light settling over everything in a slow, tranquil glow with calm, desaturated colour.",
  },
  {
    level: 1,
    label: "Groove",
    text: "A gentle pulse runs through the air, the light beginning to sway and shimmer in time with a steady rhythm as colour warms and deepens.",
  },
  {
    level: 2,
    label: "Build",
    text: "Energy surges through the scene, the light brightening and flickering faster as colour saturates into vivid jewel tones and the atmosphere tightens with rising momentum.",
  },
  {
    level: 3,
    label: "Drop",
    text: "The scene erupts into a vivid strobing frenzy, beams of saturated neon colour bursting and streaking in every direction as light pulses violently to a pounding beat.",
  },
];

/** Highest rung index on the ladder. */
export const VJ_MAX_LEVEL = VJ_LEVELS.length - 1;

/** Look up a rung by index, clamped into range. */
export function vjLevel(level: number): VJLevel {
  const i = Math.max(0, Math.min(VJ_MAX_LEVEL, Math.round(level)));
  return VJ_LEVELS[i];
}
