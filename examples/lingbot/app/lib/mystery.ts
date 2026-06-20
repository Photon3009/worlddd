// ── "The 11th Hour Protocol" — case data model ──────────────────────────
//
// A time-loop, perspective-shift co-op mystery layered on top of the
// Lingbot example. The year is 2084: Zenith Research Station's antimatter
// reactor breaches at midnight, and the final 60 minutes are trapped in a
// degrading time loop. Players ("Weavers") inhabit the digital ghosts of
// the crew — living each crew member one by one — to find out who
// sabotaged the reactor before the loop collapses for good.
//
// THE MYSTERY IS A FAIR LOGIC PUZZLE. It resolves by elimination:
//
//   • The reactor safeties were disabled at the CONTAINMENT CONSOLE at
//     11:40 PM, using Lead Engineer Theo Lin's retinal credential.
//   • So the saboteur was physically at the console at 11:40.
//   • FOUR of the five crew have a confirmed alibi for 11:40. Collect all
//     four and exactly ONE suspect is left without one — that's the killer.
//   • The credential points at Theo (a deliberate red herring): but the
//     Janitor saw Theo two decks away at 11:40, so his retina was CLONED.
//     Only one person can clone a retina — the Medic, who scans everyone.
//
//   ┌──────────────┬───────────────────────┬──────────┐
//   │ Suspect      │ Where at 11:40         │ Cleared? │
//   ├──────────────┼───────────────────────┼──────────┤
//   │ Security     │ Far docking ring       │   ✓      │
//   │ Engineer     │ Coolant sub-level      │   ✓ (framed)
//   │ Janitor      │ Air vents              │   ✓      │
//   │ VIP          │ Recorded board meeting │   ✓      │
//   │ Medic   ⚠    │ "Emergency" — FAKED    │   ✗  ←   the saboteur
//   └──────────────┴───────────────────────┴──────────┘
//
// The whole feature is ADDITIVE. Nothing here touches the classic app.
//
// HOW THE REACTOR MODELS MAP (per the model lineup):
//   • LingBot      → the walkable station world each host explores (core).
//   • Helios       → voice/prompt world shifts: the midnight collapse,
//                    lights cutting out, alarms — the dramatic beats.
//   • Long Live 2.0→ sub-100ms reactive NPC suspects during interrogation.
//   • Sana         → live "evidence replay" editing of captured clips.
//
// NOTE: the station art lives at /images/mystery/<id>.png. Until those
// are added we point at existing demo images as placeholders so the
// lobby thumbnails render — swap them when the real art lands.

/** Which Reactor model best drives a given host / beat. */
export type ReactorModel = "lingbot" | "helios" | "longlive" | "sana";

export interface MysteryHost {
  id: string;
  /** Role title, e.g. "The Security Chief". */
  name: string;
  /** The crew member's actual name, e.g. "Mara Kade". */
  crewName: string;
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

/** What role a clue plays in the deduction. */
export type ClueKind =
  | "sabotage" // establishes the crime: time / place / credential
  | "alibi" // places a suspect somewhere at 11:40 (clears or breaks them)
  | "means" // how the saboteur pulled it off
  | "motive" // why
  | "premeditation"; // proof it was planned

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
  kind: ClueKind;
  /** For alibi clues: which suspect this is about. */
  aboutHostId?: string;
  /** For alibi clues: where that suspect was at 11:40 PM. */
  whereabouts?: string;
  /** For alibi clues: true = alibi confirmed (cleared); false = alibi is fake. */
  clears?: boolean;
}

export interface MysteryCase {
  id: string;
  title: string;
  station: string;
  year: number;
  premise: string;
  /** The one question the player is answering. */
  question: string;
  /** Plain-language rule for how to crack it. */
  howToSolve: string;
  /** The crime's fixed coordinates. */
  sabotage: { time: string; place: string; credential: string };
  /** In-story minutes the loop spans (11:00 PM → midnight = 60). */
  loopMinutes: number;
  hosts: MysteryHost[];
  clues: Clue[];
  solution: {
    saboteurId: string;
    deviceLocation: string;
    passcode: string;
    motive: string;
    /** The full reveal, shown after a correct accusation. */
    explanation: string;
  };
}

// Accent palette — keyed so components can pick matching border/text/bg
// classes without string-building Tailwind (which the JIT can't see).
export type AccentKey =
  | "amber"
  | "cyan"
  | "emerald"
  | "fuchsia"
  | "rose";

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
  question: "Which of the five crew sabotaged the reactor?",
  howToSolve:
    "The reactor safeties were switched off at the Containment Console at 11:40 PM — so the saboteur was standing there at 11:40. Four of the five crew have an alibi for that exact minute. Collect all four alibis, and the one crew member left WITHOUT an alibi is your saboteur. The catch: no single host can see everything. Inhabit different crew members across loops — each perceives clues the others can't.",
  sabotage: {
    time: "11:40 PM",
    place: "Reactor Containment Console",
    credential: "Lead Engineer Theo Lin's retinal scan",
  },
  premise:
    "At exactly midnight, Zenith Research Station's antimatter reactor breached, vaporizing everyone aboard. Anomalous energy from the blast trapped the station's final 60 minutes in a fragmented, degrading time loop. You are a Weaver — a neural-detective hacking the digital ghosts of the crew. Inhabit them one by one, live their last hour through their eyes, and uncover which of them sabotaged the reactor — before the loop collapses for good.",
  hosts: [
    {
      id: "security_chief",
      name: "The Security Chief",
      crewName: "Mara Kade",
      shortName: "Security",
      icon: "🛡️",
      accent: "amber",
      advantage:
        "Master keys to every door, plus access to all station cameras and motion logs.",
      blindSpot:
        "Locked in the basement holding cell for the first 20 minutes of the loop (until 11:20).",
      model: "lingbot",
      spawnNote:
        "You come to on the cold floor of the basement cell. The door won't open for twenty minutes — but once it does, every door and every camera on Zenith is yours.",
      imageUrl: "/images/storm_crossing.png",
      prompt:
        "This is a third-person-view video of a broad-shouldered security chief in a charcoal tactical uniform, a holstered sidearm at the hip and a ring of master keycards clipped to the belt, walking the dim steel corridors of an orbital antimatter research station. Cold blue emergency strips run along the floor, warning placards and sealed blast doors line the walls, red status lights pulse softly in the gloom. Strict centred third-person rear view: the security chief is locked at the exact centre of the frame. The camera tracks them from behind and slightly above as they move forward and never rotates around them; arrow-key look-input turns the chief's heading instead, preserving the rear-view framing. The chief advances with a steady, deliberate stride down the metal corridor, boots ringing on the deck plates, head sweeping left and right to check each sealed doorway.",
    },
    {
      id: "lead_engineer",
      name: "The Lead Engineer",
      crewName: "Theo Lin",
      shortName: "Engineer",
      icon: "🔧",
      accent: "cyan",
      advantage:
        "The only one who can read the encrypted reactor logs and the station's system/alarm logs.",
      blindSpot:
        "Profoundly deaf — cannot hear alarms, conversations, or approaching footsteps.",
      model: "lingbot",
      spawnNote:
        "The reactor hums under your boots — you feel it more than hear it. Every log on Zenith is yours to read. But the world is silent, and silence hides things.",
      imageUrl: "/images/citadel_approach.png",
      prompt:
        "This is a third-person-view video of a lean lead engineer in a grease-streaked grey jumpsuit with rolled sleeves and a tool harness, walking through the glowing reactor hall of an orbital research station. Towering coolant manifolds and humming conduits flank a central containment column that throbs with caged blue-white antimatter light, holographic log panels flickering at junctions. Strict centred third-person rear view: the engineer is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the engineer's heading instead, preserving the rear-view framing. The engineer walks forward through the reactor hall with an unhurried gait, glancing up at the containment column, one hand trailing along a railing as warm light washes over the jumpsuit.",
    },
    {
      id: "janitor",
      name: "The Janitor",
      crewName: "Olund Pratt",
      shortName: "Janitor",
      icon: "🧹",
      accent: "emerald",
      advantage:
        "Invisible — NPCs ignore you completely; you can slip through the ventilation shafts and see into any room.",
      blindSpot:
        "No digital access cards; cannot read any encrypted terminal or sealed file.",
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
      crewName: "Dr. Cassian Voss",
      shortName: "VIP",
      icon: "🎩",
      accent: "fuchsia",
      advantage:
        "A corporate observer — invited to every restricted meeting; everyone talks freely around you.",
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
      crewName: "Dr. Aria Sun",
      shortName: "Medic",
      icon: "🩺",
      accent: "rose",
      advantage:
        "Runs the medbay — every crew member's vitals, medical records, and retinal health scans pass through your hands.",
      blindSpot:
        "Bound to duty — any medical alarm yanks you away from whatever you were doing.",
      model: "lingbot",
      spawnNote:
        "The medbay knows everyone's secrets — their hearts, their fears, their lies. And tonight, it knows one more. Dare to look.",
      imageUrl: "/images/spring_valley.png",
      prompt:
        "This is a third-person-view video of a calm station medic in clean white-and-teal scrubs with a slim diagnostic tablet, walking through the sterile medbay wing of an orbital research station. Rows of empty treatment bays glow under soft clinical light, vitals monitors blink on the walls, a faint antiseptic sheen on every surface. Strict centred third-person rear view: the medic is locked at the exact centre of the frame. The camera tracks them from behind as they move forward and never rotates around them; arrow-key look-input turns the medic's heading instead, preserving the rear-view framing. The medic walks forward through the medbay with a measured professional pace, tablet held at the side, scanning the treatment bays as the soft clinical light moves across the scrubs.",
    },
  ],
  clues: [
    // ── The crime ────────────────────────────────────────────────────────
    {
      id: "sabotage_log",
      storyTime: "11:40",
      title: "The reactor was sabotaged at 11:40",
      detail:
        "The containment safeties were manually switched off at the reactor console at 11:40 PM — authorized by Lead Engineer Theo Lin's retinal scan. Without the safeties, the breach at midnight was inevitable.",
      location: "Reactor Containment Console",
      perceivableBy: ["lead_engineer"],
      reason:
        "Only the Lead Engineer can read the encrypted reactor logs and see whose credential was used.",
      kind: "sabotage",
    },
    // ── The four alibis (clear four suspects) ────────────────────────────
    {
      id: "alibi_engineer",
      storyTime: "11:40",
      title: "Theo Lin was two decks away",
      detail:
        "At 11:40, the Engineer was elbow-deep in a burst coolant pipe in the sub-level — nowhere near the console. His credential was at the reactor, but he wasn't. It was cloned.",
      location: "Coolant Sub-level",
      perceivableBy: ["janitor"],
      reason:
        "Only the Janitor, watching from the vent above the sub-level, can place Theo far from the console.",
      kind: "alibi",
      aboutHostId: "lead_engineer",
      whereabouts: "Coolant sub-level (fixing a leak)",
      clears: true,
    },
    {
      id: "alibi_security",
      storyTime: "11:40",
      title: "Mara Kade was on the docking ring",
      detail:
        "At 11:40, the Security Chief was sealing a hull-breach alert on the far docking ring — the opposite end of the station from the reactor.",
      location: "Docking Ring",
      perceivableBy: ["security_chief", "vip_guest"],
      reason:
        "The Chief knows her own movements; the VIP was being escorted nearby and saw her.",
      kind: "alibi",
      aboutHostId: "security_chief",
      whereabouts: "Far docking ring (hull alert)",
      clears: true,
    },
    {
      id: "alibi_janitor",
      storyTime: "11:40",
      title: "Olund Pratt was up in the vents",
      detail:
        "At 11:40, the Janitor was crawling the ventilation shaft above the coolant sub-level — the vent's own motion log confirms it. (It's how he saw Theo.)",
      location: "Ventilation Shaft",
      perceivableBy: ["janitor", "security_chief"],
      reason:
        "The Janitor lived it; the Security Chief can pull the vent motion logs to confirm.",
      kind: "alibi",
      aboutHostId: "janitor",
      whereabouts: "Air vents (above the sub-level)",
      clears: true,
    },
    {
      id: "alibi_vip",
      storyTime: "11:40",
      title: "Dr. Voss was in the board meeting",
      detail:
        "At 11:40, the VIP was in a recorded board meeting in the conference pod — three witnesses and a timestamped transcript put him there the whole time.",
      location: "Conference Pod",
      perceivableBy: ["vip_guest", "security_chief"],
      reason:
        "The VIP attended it; the Security Chief can review the meeting's camera feed.",
      kind: "alibi",
      aboutHostId: "vip_guest",
      whereabouts: "Recorded board meeting",
      clears: true,
    },
    {
      id: "alibi_medic_broken",
      storyTime: "11:35",
      title: "The Medic's emergency was a lie",
      detail:
        "Dr. Sun claimed she was rushing to a medical emergency at 11:35 — but medbay records show NO patient was ever admitted. The alarm was triggered from her own tablet and cancelled two minutes later. It cleared the reactor hall of witnesses.",
      location: "Medbay / Alarm System",
      perceivableBy: ["medic", "lead_engineer"],
      reason:
        "The Medic's own records expose it; the Engineer can read the alarm-system log (he couldn't hear the alarm, but the log doesn't lie).",
      kind: "alibi",
      aboutHostId: "medic",
      whereabouts: "“Responding to an emergency” — FAKED",
      clears: false,
    },
    // ── Means · motive · premeditation (corroboration) ───────────────────
    {
      id: "means_retina",
      storyTime: "11:10",
      title: "Theo's retina was cloned in the medbay",
      detail:
        "Every crew member's retina is captured in the medbay's health scans. At 11:10, Dr. Sun ran a 'mandatory checkup' on Theo Lin — and his retinal template was exported from her terminal minutes later. That's the credential that opened the console.",
      location: "Medbay",
      perceivableBy: ["medic", "lead_engineer"],
      reason:
        "Only the Medic's records — or the Engineer reading the data-export log — reveal who could copy a retina.",
      kind: "means",
      aboutHostId: "medic",
    },
    {
      id: "motive_coverup",
      storyTime: "11:20",
      title: "The reactor was poisoning the crew",
      detail:
        "Sealed medical files show the antimatter tests were causing radiation sickness across the crew. The corporation ordered the data buried. Dr. Sun had flagged it for weeks — and been ignored.",
      location: "Sealed Medical Files",
      perceivableBy: ["medic", "vip_guest"],
      reason:
        "The Medic wrote the files; the VIP, a corporate observer, holds the order to bury them.",
      kind: "motive",
      aboutHostId: "medic",
    },
    {
      id: "premed_pod",
      storyTime: "11:50",
      title: "The escape pod was prepped for one",
      detail:
        "The escape pod was fueled and primed for a single occupant, its launch sequence (8-4-2-7-1-9) keyed to Dr. Sun's biometric. She always meant to be the only survivor.",
      location: "Escape Pod Bay",
      perceivableBy: ["medic"],
      reason:
        "Only by daring to inhabit the saboteur herself do you find the prepped pod — and the launch code.",
      kind: "premeditation",
      aboutHostId: "medic",
    },
  ],
  solution: {
    saboteurId: "medic",
    deviceLocation: "Reactor Containment Console — manual safety override",
    passcode: "842719",
    motive:
      "The reactor's antimatter tests were poisoning the crew; the corporation ordered it buried. Dr. Sun chose to end it — and erase the evidence — by triggering the breach, planning to be the only one to escape.",
    explanation:
      "Dr. Aria Sun, the Station Medic. She cloned Theo Lin's retina during an 11:10 'checkup', faked a medical emergency at 11:35 to clear the reactor hall, then used the cloned credential to switch off the safeties at 11:40 — framing the Engineer. Every other crew member has a confirmed alibi for 11:40; only Sun's was a lie. Motive: the reactor was killing the crew and the truth was being buried. Her escape pod was prepped for one.",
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

/** The alibi clue concerning a given suspect, if any. */
export function alibiFor(
  caseData: MysteryCase,
  hostId: string,
): Clue | null {
  return (
    caseData.clues.find(
      (c) => c.kind === "alibi" && c.aboutHostId === hostId,
    ) ?? null
  );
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
