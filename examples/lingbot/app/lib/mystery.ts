// ── "The 11th Hour Protocol" — case data model ──────────────────────────
//
// A time-loop, perspective-shift co-op mystery layered on top of the
// Lingbot example. The year is 2084: Zenith Research Station's antimatter
// reactor breaches at midnight, and the final 60 minutes are trapped in a
// degrading time loop. Players ("Weavers") inhabit the digital ghosts of
// the crew — living each crew member one by one — to find out who
// sabotaged the reactor before the loop collapses for good.
//
// The whole feature is ADDITIVE. Nothing here touches the classic app;
// it only describes the case so the /mystery shell has something to drive.
//
// HOW THE REACTOR MODELS MAP (per the model lineup):
//   • LingBot      → the walkable station world each host explores (core).
//   • Helios       → voice/prompt world shifts: the midnight collapse,
//                    lights cutting out, alarms — the dramatic beats.
//   • Long Live 2.0→ sub-100ms reactive NPC suspects during interrogation.
//   • Sana         → live "evidence replay" editing of captured clips.
//
// Each host's `prompt` follows the same long-paragraph, strict-centred
// rear-view style the Lingbot scenes use (see app/lib/scenes.ts) so the
// realtime movement commands read as the character walking, not a camera
// orbit. `imageUrl` is the reference image the model conditions on.
//
// NOTE: the station art lives at /images/mystery/<id>.png. Until those
// are added we point at existing demo images as placeholders so the
// lobby thumbnails render — swap them when the real art lands.

/** Which Reactor model best drives a given host / beat. */
export type ReactorModel = "lingbot" | "helios" | "longlive" | "sana";

export interface MysteryHost {
  id: string;
  /** Full title, e.g. "The Security Chief". */
  name: string;
  /** Short label for tight UI, e.g. "Security". */
  shortName: string;
  /** Emoji used as the host's sigil throughout the HUD. */
  icon: string;
  /** Tailwind accent key — see ACCENTS below. */
  accent: AccentKey;
  /** The one thing only this host can do. */
  advantage: string;
  /** The one thing this host can never do — the reason you need the others. */
  blindSpot: string;
  /** Which Reactor model best fits inhabiting this host. */
  model: ReactorModel;
  /** Flavor line shown on the spawn / dive screen. */
  spawnNote: string;
  /** Reference image the Lingbot session conditions on (host POV). */
  imageUrl: string;
  /** Long-paragraph Lingbot scene prompt for this host's walk of the station. */
  prompt: string;
}

export interface Clue {
  id: string;
  /** In-story clock when this becomes perceivable, "HH:MM" on the 11→12 hour. */
  storyTime: string;
  title: string;
  detail: string;
  location: string;
  /** Host ids who can actually perceive this clue this loop. */
  perceivableBy: string[];
  /** Why it's locked to those hosts (the asymmetry payoff). */
  reason: string;
}

export interface MysteryCase {
  id: string;
  title: string;
  station: string;
  year: number;
  premise: string;
  /** In-story minutes the loop spans (11:00 PM → midnight = 60). */
  loopMinutes: number;
  hosts: MysteryHost[];
  clues: Clue[];
  solution: {
    saboteurId: string;
    deviceLocation: string;
    passcode: string;
    motive: string;
  };
}

// Accent palette — keyed so components can pick matching border/text/bg
// classes without string-building Tailwind (which the JIT can't see).
export type AccentKey =
  | "amber"
  | "cyan"
  | "emerald"
  | "fuchsia"
  | "rose"
  | "violet";

export const ACCENTS: Record<
  AccentKey,
  { text: string; border: string; bg: string; dot: string; ring: string }
> = {
  amber: {
    text: "text-amber-300",
    border: "border-amber-500/60",
    bg: "bg-amber-500/10",
    dot: "bg-amber-400",
    ring: "ring-amber-500/40",
  },
  cyan: {
    text: "text-cyan-300",
    border: "border-cyan-500/60",
    bg: "bg-cyan-500/10",
    dot: "bg-cyan-400",
    ring: "ring-cyan-500/40",
  },
  emerald: {
    text: "text-emerald-300",
    border: "border-emerald-500/60",
    bg: "bg-emerald-500/10",
    dot: "bg-emerald-400",
    ring: "ring-emerald-500/40",
  },
  fuchsia: {
    text: "text-fuchsia-300",
    border: "border-fuchsia-500/60",
    bg: "bg-fuchsia-500/10",
    dot: "bg-fuchsia-400",
    ring: "ring-fuchsia-500/40",
  },
  rose: {
    text: "text-rose-300",
    border: "border-rose-500/60",
    bg: "bg-rose-500/10",
    dot: "bg-rose-400",
    ring: "ring-rose-500/40",
  },
  violet: {
    text: "text-violet-300",
    border: "border-violet-500/60",
    bg: "bg-violet-500/10",
    dot: "bg-violet-400",
    ring: "ring-violet-500/40",
  },
};

/** Human label for each model, for HUD chips. */
export const MODEL_LABELS: Record<ReactorModel, string> = {
  lingbot: "LingBot",
  helios: "Helios",
  longlive: "Long Live 2.0",
  sana: "Sana",
};

// ── The case ────────────────────────────────────────────────────────────

export const ZENITH_CASE: MysteryCase = {
  id: "zenith",
  title: "The 11th Hour Protocol",
  station: "Zenith Research Station",
  year: 2084,
  loopMinutes: 60,
  premise:
    "At exactly midnight, Zenith Research Station's antimatter reactor breached, vaporizing everyone aboard. Anomalous energy from the blast trapped the station's final 60 minutes in a fragmented, degrading time loop. You are a Weaver — a neural-detective hacking the digital ghosts of the crew. Inhabit them one by one, live their last hour through their eyes, and uncover who sabotaged the reactor — before the loop collapses for good.",
  hosts: [
    {
      id: "security_chief",
      name: "The Security Chief",
      shortName: "Security",
      icon: "🛡️",
      accent: "amber",
      advantage:
        "Master keys to every physical door on the station; carries a sidearm.",
      blindSpot:
        "Locked in the basement holding cell for the first 20 minutes of the loop.",
      model: "lingbot",
      spawnNote:
        "You come to on the cold floor of the basement. The cell door won't open for twenty minutes — but after that, no door on Zenith can stop you.",
      imageUrl: "/images/storm_crossing.png",
      prompt:
        "This is a third-person-view video of a broad-shouldered security chief in a charcoal tactical uniform, a holstered sidearm at the hip and a ring of master keycards clipped to the belt, walking the dim steel corridors of an orbital antimatter research station. Cold blue emergency strips run along the floor, warning placards and sealed blast doors line the walls, red status lights pulse softly in the gloom. Strict centred third-person rear view: the security chief is locked at the exact centre of the frame. The camera tracks them from behind and slightly above as they move forward and never rotates around them; arrow-key look-input turns the chief's heading instead, preserving the rear-view framing. The chief advances with a steady, deliberate stride down the metal corridor, boots ringing on the deck plates, head sweeping left and right to check each sealed doorway.",
    },
    {
      id: "lead_engineer",
      name: "The Lead Engineer",
      shortName: "Engineer",
      icon: "🔧",
      accent: "cyan",
      advantage:
        "Full access to the reactor logs; can bypass any retinal scanner.",
      blindSpot:
        "Profoundly deaf — cannot hear alarms, conversations, or approaching footsteps.",
      model: "lingbot",
      spawnNote:
        "The reactor hums under your boots — you feel it more than hear it. The logs are yours to read. But the world is silent, and silence hides things.",
      imageUrl: "/images/citadel_approach.png",
      prompt:
        "This is a third-person-view video of a lean lead engineer in a grease-streaked grey jumpsuit with rolled sleeves and a tool harness, walking through the glowing reactor hall of an orbital research station. Towering coolant manifolds and humming conduits flank a central containment column that throbs with caged blue-white antimatter light, holographic log panels flickering at junctions. Strict centred third-person rear view: the engineer is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the engineer's heading instead, preserving the rear-view framing. The engineer walks forward through the reactor hall with an unhurried gait, glancing up at the containment column, one hand trailing along a railing as warm light washes over the jumpsuit.",
    },
    {
      id: "janitor",
      name: "The Janitor",
      shortName: "Janitor",
      icon: "🧹",
      accent: "emerald",
      advantage:
        "Invisible — NPCs ignore you completely; you can slip through the ventilation shafts.",
      blindSpot:
        "No digital access cards; cannot read any encrypted terminal or sealed email.",
      model: "lingbot",
      spawnNote:
        "Nobody looks twice at the janitor. Mop in hand, you drift past secrets they'd kill to keep — and the vents take you everywhere the doors won't.",
      imageUrl: "/images/storm_crossing.png",
      prompt:
        "This is a third-person-view video of a wiry janitor in a faded olive coverall pushing a wheeled cleaning cart down the service corridors of an orbital research station. Exposed pipework and low-hanging cable runs crowd the narrow passage, a grated vent opening yawns in one wall, dim utility lighting throwing long shadows. Strict centred third-person rear view: the janitor is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the janitor's heading instead, preserving the rear-view framing. The janitor shuffles forward at an easy unhurried pace, the cart's wheels rattling over the deck seams, head down, utterly unremarkable as crew members pass without a glance.",
    },
    {
      id: "vip_guest",
      name: "The VIP Guest",
      shortName: "VIP",
      icon: "🎩",
      accent: "fuchsia",
      advantage:
        "Everyone talks to you; you're invited into every restricted meeting on the station.",
      blindSpot:
        "An outsider — you don't know the station layout or any passwords.",
      model: "lingbot",
      spawnNote:
        "Doors open before you knock and everyone wants your ear — but Zenith is a maze to you, and you don't know which words are the ones that matter.",
      imageUrl: "/images/misted_kingdom.png",
      prompt:
        "This is a third-person-view video of a poised VIP guest in an immaculate tailored navy suit with a visitor's lanyard, walking through the bright executive concourse of an orbital research station. Polished pale floors reflect soft overhead light, glass meeting pods and a panoramic starfield window line the walls, crew members nodding deferentially as they pass. Strict centred third-person rear view: the guest is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the guest's heading instead, preserving the rear-view framing. The guest strolls forward across the gleaming concourse with confident unhurried steps, chin level, taking in the unfamiliar surroundings as deferential crew step aside.",
    },
    {
      id: "medic",
      name: "The Station Medic",
      shortName: "Medic",
      icon: "🩺",
      accent: "rose",
      advantage:
        "Access to the medbay and every crew member's vitals and medical records.",
      blindSpot:
        "Bound to duty — any injury alarm yanks you away from whatever you were investigating.",
      model: "lingbot",
      spawnNote:
        "The medbay knows everyone's secrets — their hearts, their fears, their lies. But when the alarm sounds, you go. You always go.",
      imageUrl: "/images/spring_valley.png",
      prompt:
        "This is a third-person-view video of a calm station medic in clean white-and-teal scrubs with a slim diagnostic tablet, walking through the sterile medbay wing of an orbital research station. Rows of empty treatment bays glow under soft clinical light, vitals monitors blink on the walls, a faint antiseptic sheen on every surface. Strict centred third-person rear view: the medic is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the medic's heading instead, preserving the rear-view framing. The medic walks forward through the medbay with a measured professional pace, tablet held at the side, scanning the treatment bays as the soft clinical light moves across the scrubs.",
    },
    {
      id: "saboteur",
      name: "The Saboteur",
      shortName: "?????",
      icon: "🕳️",
      accent: "violet",
      advantage:
        "Holds the launch codes for the escape pod — and knows exactly what was done to the reactor.",
      blindSpot:
        "One of the six hosts is the killer. You won't know who until you inhabit them.",
      model: "lingbot",
      spawnNote:
        "This neural signature is corrupted — heavily encrypted, redacted at the source. Whoever this was, they did not want to be remembered. Dive at your own risk.",
      imageUrl: "/images/storm_crossing.png",
      prompt:
        "This is a third-person-view video of a hooded figure in a featureless dark grey environment suit, face obscured, moving with quiet purpose through the shadowed maintenance underdecks of an orbital research station. Flickering failing lights stutter over bare bulkheads and warning stripes, glitching corrupted data-glyphs drifting at the edges of the frame as if the memory itself is degrading. Strict centred third-person rear view: the figure is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the figure's heading instead, preserving the rear-view framing. The figure advances forward through the dim underdecks with deliberate measured steps, glancing back over one shoulder, the corrupted glyphs smearing and reforming as the degraded memory plays on.",
    },
  ],
  clues: [
    {
      id: "argument_lab",
      storyTime: "11:15",
      title: "A heated argument in the lab",
      detail:
        "Two raised voices behind the sealed lab door — a furious exchange about 'who authorized the override.' The words are clear, but you can't see the speakers.",
      location: "Research Lab",
      perceivableBy: ["vip_guest", "medic"],
      reason:
        "Only those with lab clearance are near enough to hear. The Engineer is in the lab too — but is deaf, so the words are lost on them.",
    },
    {
      id: "wrench_corridor",
      storyTime: "11:45",
      title: "A figure running with a bloody wrench",
      detail:
        "Someone sprints down the maintenance corridor clutching a wrench slick with blood, ducking out of sight toward the reactor.",
      location: "Maintenance Corridor",
      perceivableBy: ["janitor", "security_chief"],
      reason:
        "Only visible from the vents (Janitor) or by someone patrolling the corridors after the cell unlocks (Security Chief).",
    },
    {
      id: "reactor_override_log",
      storyTime: "11:30",
      title: "An unauthorized override in the reactor logs",
      detail:
        "The containment safeties were manually disabled at 11:28 using a retinal credential that should not have had access.",
      location: "Reactor Hall",
      perceivableBy: ["lead_engineer"],
      reason:
        "Only the Lead Engineer can read the encrypted reactor logs and recognise the stolen credential.",
    },
    {
      id: "encrypted_email",
      storyTime: "11:05",
      title: "A sealed message: 'pod prepped, codes confirmed'",
      detail:
        "An encrypted terminal message arranging a quiet exit on the escape pod before midnight — proof someone planned to survive.",
      location: "Comms Terminal",
      perceivableBy: ["lead_engineer", "vip_guest"],
      reason:
        "Requires a digital access card to decrypt. The Janitor walks right past it but can't read a word.",
    },
    {
      id: "vitals_spike",
      storyTime: "11:20",
      title: "A crew member's vitals spike to panic levels",
      detail:
        "One crew member's heart rate flatlines into terror at 11:20 — and the medical record was accessed and edited minutes later.",
      location: "Medbay",
      perceivableBy: ["medic"],
      reason:
        "Only the Medic can read live vitals and notice the tampered record.",
    },
    {
      id: "pod_codes",
      storyTime: "11:50",
      title: "The escape-pod launch codes",
      detail:
        "A six-digit launch sequence, muttered aloud and entered into the pod console: 8-4-2-7-1-9.",
      location: "Escape Pod Bay",
      perceivableBy: ["saboteur"],
      reason:
        "Only the Saboteur knows the codes — you must dive into the killer to learn them.",
    },
  ],
  solution: {
    saboteurId: "vip_guest",
    deviceLocation: "Reactor Hall — coolant manifold #3",
    passcode: "842719",
    motive:
      "The 'VIP guest' was a corporate plant sent to bury Zenith's research and erase the crew — the escape pod was always meant for one.",
  },
};

/** Look up a host by id within a case. */
export function findHost(
  caseData: MysteryCase,
  id: string | null | undefined,
): MysteryHost | null {
  if (!id) return null;
  return caseData.hosts.find((h) => h.id === id) ?? null;
}

/** Parse an "HH:MM" story time into minutes-after-11:00 PM (0–60). */
export function storyTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  // The loop runs 11:00 PM (23:00) → midnight (24:00). 11:15 → 15.
  return (h - 23) * 60 + m;
}

/** Format minutes-after-11:00 back into the in-story clock, e.g. 15 → "11:15 PM". */
export function minutesToStoryClock(min: number): string {
  const total = 23 * 60 + Math.min(Math.max(Math.floor(min), 0), 60);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const ampm = h24 >= 12 && h24 < 24 ? "PM" : "AM";
  // midnight (24:00 → h24 0) reads as 12:00 AM
  return `${h12}:${String(m).padStart(2, "0")} ${h24 === 0 ? "AM" : ampm}`;
}
