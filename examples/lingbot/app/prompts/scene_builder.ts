/**
 * Scene Builder - Dynamic Prompt Composition System
 *
 * Loads time-slotted prompts from markdown files and composes them with
 * location details and discovered clue context to create rich, dynamic
 * scene prompts for the Mystery game.
 *
 * Usage:
 *   const prompt = await buildScenePrompt({
 *     hostId: 'security_chief',
 *     timeSlot: '11_40-11_50',
 *     location: 'docking_ring',
 *     discovered: new Set(['sabotage_log', 'alibi_engineer']),
 *     elapsed: 45
 *   });
 *
 *   setPrompt({ prompt });
 */

import { promises as fs } from 'fs';
import path from 'path';
import { ZENITH_CASE, type MysteryHost, type Clue } from '../lib/mystery';

// Time slot definitions (6 slots, 10 minutes each)
export const TIME_SLOTS = [
  '11_00-11_10',
  '11_10-11_20',
  '11_20-11_30',
  '11_30-11_40',
  '11_40-11_50', // Critical alibi window
  '11_50-12_00'
] as const;

export type TimeSlot = typeof TIME_SLOTS[number];

// Location identifiers
export const LOCATIONS = [
  'gateway',
  'common_area',
  'reactor_hall',
  'medbay',
  'corridors',
  'docking_ring',
  'coolant_sublevel',
  'air_vents',
  'conference_pod',
  'escape_pods',
  'laboratory',
  'admin_office'
] as const;

export type Location = typeof LOCATIONS[number];

export interface SceneContext {
  /** Host character ID (e.g., 'security_chief') */
  hostId: string;

  /** Time slot (e.g., '11_40-11_50') */
  timeSlot: TimeSlot;

  /** Optional location override (defaults to host's time-slot location) */
  location?: Location;

  /** Set of discovered clue IDs (for context additions) */
  discovered?: Set<string>;

  /** Real-world seconds elapsed in loop (for fine-grained timing) */
  elapsed?: number;

  /** Story minutes elapsed (0-60) */
  storyMinutes?: number;
}

/**
 * Main scene builder function
 * Composes a complete prompt from time slot + location + context
 */
export async function buildScenePrompt(context: SceneContext): Promise<string> {
  const { hostId, timeSlot, location, discovered, elapsed, storyMinutes } = context;

  // Load the time-slotted prompt markdown
  const timeSlotPath = path.join(
    process.cwd(),
    'app',
    'prompts',
    hostId,
    'timeslots',
    `${timeSlot}.md`
  );

  let basePrompt: string;
  try {
    const content = await fs.readFile(timeSlotPath, 'utf-8');
    basePrompt = extractScenePrompt(content);
  } catch (error) {
    console.warn(`Time slot prompt not found: ${timeSlotPath}, using fallback`);
    basePrompt = getFallbackPrompt(hostId);
  }

  // Optional: Load location-specific details if location override provided
  if (location) {
    const locationDetails = await getLocationDetails(hostId, location);
    if (locationDetails) {
      basePrompt = basePrompt + '\n\n' + locationDetails;
    }
  }

  // Add context clues if any are discovered and relevant
  if (discovered && discovered.size > 0) {
    const clueContext = buildClueContext(hostId, timeSlot, discovered);
    if (clueContext) {
      basePrompt = basePrompt + '\n\n' + clueContext;
    }
  }

  return basePrompt;
}

/**
 * Extract the main "Scene Prompt" section from markdown
 */
function extractScenePrompt(markdown: string): string {
  const match = markdown.match(/## Scene Prompt\s+([\s\S]+?)(?=\n## |$)/);
  if (!match) {
    // Fallback: return everything after first heading
    return markdown.split('\n').slice(1).join('\n').trim();
  }
  return match[1].trim();
}

/**
 * Get location-specific environmental details
 */
async function getLocationDetails(hostId: string, location: Location): Promise<string | null> {
  const locationPath = path.join(
    process.cwd(),
    'app',
    'prompts',
    hostId,
    'locations',
    `${location}.md`
  );

  try {
    const content = await fs.readFile(locationPath, 'utf-8');
    return extractScenePrompt(content);
  } catch {
    return null; // Location-specific prompt not found, skip
  }
}

/**
 * Build contextual clue additions based on what's been discovered
 */
function buildClueContext(
  hostId: string,
  timeSlot: TimeSlot,
  discovered: Set<string>
): string | null {
  const host = ZENITH_CASE.hosts.find(h => h.id === hostId);
  if (!host) return null;

  // Find clues perceivable by this host during this time slot
  const relevantClues = ZENITH_CASE.clues.filter(clue => {
    // Must be perceivable by this host
    if (!clue.perceivableBy.includes(hostId)) return false;

    // Must be within the time slot window
    const clueMinutes = parseTimeSlot(clue.storyTime);
    const [slotStart] = parseTimeSlotRange(timeSlot);

    // Clue is relevant if it appears during or before this time slot
    return clueMinutes <= slotStart + 10;
  });

  if (relevantClues.length === 0) return null;

  // Build context string
  const contextParts = relevantClues
    .filter(clue => discovered.has(clue.id))
    .map(clue => `[KNOWN: ${clue.title}]`);

  if (contextParts.length === 0) return null;

  return `\n**Background Knowledge**: ${contextParts.join(' ')}`;
}

/**
 * Parse story time "HH:MM" to minutes after 11:00 PM
 */
function parseTimeSlot(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h - 23) * 60 + m; // 11:00 PM = 23:00 → 0 minutes
}

/**
 * Parse time slot range "11_XX-11_YY" to [start_minutes, end_minutes]
 */
function parseTimeSlotRange(slot: TimeSlot): [number, number] {
  const match = slot.match(/(\d{2})_(\d{2})-(\d{2})_(\d{2})/);
  if (!match) return [0, 10];

  const [, h1, m1, h2, m2] = match.map(Number);
  const start = (h1 - 23) * 60 + m1;
  const end = (h2 === 12 ? 60 : (h2 - 23) * 60 + m2);

  return [start, end];
}

/**
 * Fallback prompt if time-slot file not found
 */
function getFallbackPrompt(hostId: string): string {
  const host = ZENITH_CASE.hosts.find(h => h.id === hostId);
  if (!host) {
    return "This is a third-person-view video of a crew member walking through Zenith Research Station.";
  }

  // Return the host's base prompt from mystery.ts
  return host.prompt;
}

/**
 * Get the appropriate time slot for a given story minute (0-60)
 */
export function getTimeSlotForMinute(minute: number): TimeSlot {
  if (minute < 10) return '11_00-11_10';
  if (minute < 20) return '11_10-11_20';
  if (minute < 30) return '11_20-11_30';
  if (minute < 40) return '11_30-11_40';
  if (minute < 50) return '11_40-11_50';
  return '11_50-12_00';
}

/**
 * Get the appropriate time slot for elapsed real-world seconds
 * @param elapsed - Real-world seconds elapsed in loop
 * @param loopSeconds - Total real-world seconds for full loop (default 90)
 */
export function getTimeSlotForElapsed(
  elapsed: number,
  loopSeconds: number = 90
): TimeSlot {
  const storyMinute = (elapsed / loopSeconds) * 60;
  return getTimeSlotForMinute(storyMinute);
}

/**
 * Preload all prompts for a host into memory (optimization)
 */
export async function preloadHostPrompts(hostId: string): Promise<Map<TimeSlot, string>> {
  const prompts = new Map<TimeSlot, string>();

  for (const slot of TIME_SLOTS) {
    try {
      const prompt = await buildScenePrompt({ hostId, timeSlot: slot });
      prompts.set(slot, prompt);
    } catch (error) {
      console.warn(`Failed to preload ${hostId}/${slot}:`, error);
    }
  }

  return prompts;
}

/**
 * Dynamic prompt updater - call this during the loop to get time-appropriate prompts
 *
 * Example usage in MysteryStage:
 *
 *   useEffect(() => {
 *     const storyMin = (elapsed / LOOP_SECONDS) * 60;
 *     const slot = getTimeSlotForMinute(storyMin);
 *
 *     buildScenePrompt({
 *       hostId: host.id,
 *       timeSlot: slot,
 *       discovered,
 *       elapsed,
 *       storyMinutes: storyMin
 *     }).then(newPrompt => {
 *       if (newPrompt !== currentPrompt) {
 *         setPrompt({ prompt: newPrompt });
 *       }
 *     });
 *   }, [elapsed, host.id, discovered]);
 */
export async function updateScenePromptForElapsed(
  hostId: string,
  elapsed: number,
  loopSeconds: number,
  discovered: Set<string>
): Promise<string> {
  const storyMinutes = (elapsed / loopSeconds) * 60;
  const timeSlot = getTimeSlotForMinute(storyMinutes);

  return buildScenePrompt({
    hostId,
    timeSlot,
    discovered,
    elapsed,
    storyMinutes
  });
}
