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
//   • FIVE of the six crew have a confirmed alibi for 11:40. Collect all
//     five and exactly ONE suspect is left without one — that's the killer.
//   • The credential points at Theo (a deliberate red herring): but the
//     Janitor saw Theo two decks away at 11:40, so his retina was CLONED.
//     Only one person can clone a retina from the admin scan database —
//     the Secretary, who controls every credential record.
//
//   ┌──────────────┬───────────────────────┬──────────┐
//   │ Suspect      │ Where at 11:40         │ Cleared? │
//   ├──────────────┼───────────────────────┼──────────┤
//   │ Security     │ Far docking ring       │   ✓      │
//   │ Engineer     │ Coolant sub-level      │   ✓ (framed)
//   │ Janitor      │ Air vents              │   ✓      │
//   │ VIP          │ Recorded board meeting │   ✓      │
//   │ Scientist    │ Sealed research lab    │   ✓      │
//   │ Secretary ⚠  │ "Emergency" — FAKED    │   ✗  ←   the saboteur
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
  /**
   * Reference image the Lingbot session conditions on (host POV). LingBot is
   * image-to-video, so THIS is the single biggest lever on how the world
   * looks — a mismatched image fights the prompt. Point this at real station
   * art under /images/mystery/<id>.png.
   */
  imageUrl: string;
  /**
   * Fallback used if `imageUrl` 404s (e.g. the station art hasn't been added
   * yet). An existing demo image so the dive still runs — but it's the wrong
   * setting, so expect the prompt and image to disagree until real art lands.
   */
  fallbackImageUrl: string;
  /**
   * Character portrait (a face) for the UI — lobby cards, deduction board,
   * verdict. Separate from `imageUrl` on purpose: a head-on portrait is a
   * great avatar but a poor LingBot world-seed, so the two can diverge once
   * proper third-person station scenes are added for the seed.
   */
  avatarUrl: string;
  /** Long-paragraph Lingbot scene prompt for this host's walk of the station. */
  prompt: string;
  /** Room id this host wakes up in at 11:00 PM. */
  startRoom: string;
  /** Room ids this host can physically reach (drives what they can witness). */
  accessibleRooms: string[];
  /** Plain-language hook: what living this host's hour lets you uncover. */
  investigationHint: string;
  /**
   * Optional in-dive interactions — a door or object the player can act on,
   * which swaps the live LingBot world to a reveal scene and surfaces a clue.
   */
  interactions?: HostInteraction[];
}

/** A door/object the player can interact with during a host's dive. */
export interface HostInteraction {
  id: string;
  /** Button label, e.g. "Enter the bathroom". */
  label: string;
  icon: string;
  /** LingBot prompt the world swaps to when this is triggered (the reveal). */
  prompt: string;
  /** The clue surfaced in the feed when this interaction fires. */
  clue: Clue;
  /**
   * Optional: re-seed the live LingBot world with this image on entry, so the
   * reveal room can look distinct from the corridor (best-effort mid-session).
   */
  imageUrl?: string;
  /**
   * Optional spoken exchange unlocked by a "talk" action once you've walked up
   * to the person inside the reveal scene (played aloud via speech synthesis).
   */
  dialogue?: DialogueLine[];
  /** Label for the talk action button (default "Talk"). */
  talkLabel?: string;
}

/** One line of an interactive spoken exchange. */
export interface DialogueLine {
  /** Who is speaking (display name). */
  speaker: string;
  text: string;
  /** True if this is the player/host speaking; false/undefined = the NPC. */
  self?: boolean;
}

/** A location aboard the station — the "world" the mystery plays out in. */
export interface Room {
  id: string;
  name: string;
  description: string;
  /** Emoji marker for maps / lists. */
  icon: string;
}

/** A public beat in the night's timeline — what's known to have happened. */
export interface TimelineBeat {
  time: string;
  roomId: string;
  summary: string;
}

/** What role a clue plays in the deduction. */
export type ClueKind =
  | "sabotage" // establishes the crime: time / place / credential
  | "alibi" // places a suspect somewhere at 11:40 (clears or breaks them)
  | "means" // how the saboteur pulled it off
  | "motive" // why
  | "premeditation" // proof it was planned
  | "event"; // an interaction-triggered dramatic reveal during a dive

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
  /** The locations the mystery plays out in. */
  rooms: Room[];
  /** The night's public timeline — what the station records show happened. */
  timeline: TimelineBeat[];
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
  | "rose"
  | "indigo";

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
  indigo: {
    text: "text-indigo-300",
    border: "border-indigo-500/60",
    bg: "bg-indigo-500/10",
    dot: "bg-indigo-400",
    ring: "ring-indigo-500/40",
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
  question: "Which of the six crew sabotaged the reactor?",
  howToSolve:
    "The reactor safeties were switched off at the Containment Console at 11:40 PM — so the saboteur was standing there at 11:40. Five of the six crew have an alibi for that exact minute. Collect all five alibis, and the one crew member left WITHOUT an alibi is your saboteur. The catch: no single host can see everything. Inhabit different crew members across loops — each perceives clues the others can't.",
  sabotage: {
    time: "11:40 PM",
    place: "Reactor Containment Console",
    credential: "Lead Engineer Theo Lin's retinal scan",
  },
  premise:
    "At exactly midnight, Zenith Research Station's antimatter reactor breached, vaporizing everyone aboard. Anomalous energy from the blast trapped the station's final 60 minutes in a fragmented, degrading time loop. You are a Weaver — a neural-detective hacking the digital ghosts of the crew. Inhabit them one by one, live their last hour through their eyes, and uncover which of them sabotaged the reactor — before the loop collapses for good.",
  rooms: [
    {
      id: "detention",
      name: "Detention Block",
      icon: "🔒",
      description:
        "Basement holding cells. The Security Chief starts the loop locked in here until the doors auto-release at 11:20.",
    },
    {
      id: "reactor",
      name: "Reactor Hall",
      icon: "☢️",
      description:
        "The glowing antimatter containment column and its safety console — the scene of the sabotage at 11:40.",
    },
    {
      id: "sublevel",
      name: "Coolant Sub-level",
      icon: "🔧",
      description:
        "Two decks below the reactor: coolant manifolds and the burst pipe the Engineer was fixing at 11:40.",
    },
    {
      id: "vents",
      name: "Ventilation Shafts",
      icon: "🕸️",
      description:
        "The crawlspace lattice threading every room. The Janitor's invisible highway — and the only window onto the sub-level.",
    },
    {
      id: "concourse",
      name: "Executive Concourse",
      icon: "🪟",
      description:
        "The corporate concourse and its glass conference pod, where the board meeting ran through 11:40.",
    },
    {
      id: "admin",
      name: "Administrative Wing",
      icon: "📋",
      description:
        "Personnel files, schedules, credential logs and the retinal-scan database — everything the Secretary controls.",
    },
    {
      id: "lab",
      name: "Research Lab",
      icon: "🔬",
      description:
        "The sealed antimatter research lab where the Chief Scientist runs stability tests.",
    },
    {
      id: "docking",
      name: "Docking Ring",
      icon: "🛰️",
      description:
        "The station's far rim, where a hull-breach alert pulled the Security Chief at 11:40.",
    },
    {
      id: "pod",
      name: "Escape Pod Bay",
      icon: "🚀",
      description:
        "A single-occupant lifeboat, fueled and primed before midnight.",
    },
  ],
  // The night's PUBLIC timeline — what the station records show on the
  // surface. The clues you gather reinterpret these innocent-looking beats
  // (a 'stress test', a 'checkup', an 'alarm') into the sabotage.
  timeline: [
    {
      time: "11:00",
      roomId: "detention",
      summary:
        "Shift change. The Security Chief is held in detention after a scheduling 'error'.",
    },
    {
      time: "11:00",
      roomId: "reactor",
      summary: "A reactor stress-test is scheduled for 11:40; the hall is busy with prep.",
    },
    {
      time: "11:10",
      roomId: "admin",
      summary: "Routine personnel record audits run in the admin wing.",
    },
    {
      time: "11:15",
      roomId: "reactor",
      summary: "A closed-door dispute is logged near the lab: 'who authorized the override?'",
    },
    {
      time: "11:20",
      roomId: "concourse",
      summary: "A corporate briefing convenes in the conference pod; detention auto-releases the Chief.",
    },
    {
      time: "11:30",
      roomId: "lab",
      summary: "Antimatter stability tests begin in the sealed research lab.",
    },
    {
      time: "11:30",
      roomId: "reactor",
      summary: "Containment safety margins start reading abnormal in the logs.",
    },
    {
      time: "11:35",
      roomId: "admin",
      summary: "A station-wide admin alert sounds — the reactor hall empties.",
    },
    {
      time: "11:40",
      roomId: "reactor",
      summary: "The stress-test window. The containment safeties go offline. ← the sabotage.",
    },
    {
      time: "11:50",
      roomId: "pod",
      summary: "An escape-pod pre-flight check is logged.",
    },
    {
      time: "12:00",
      roomId: "reactor",
      summary: "Containment breach. The loop resets.",
    },
  ],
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
      imageUrl: "/images/mystery/scenes/security_gate.png",
      fallbackImageUrl: "/images/storm_crossing.png",
      avatarUrl: "/images/mystery/security_chief.png",
      prompt:
        "This is a third-person-view video of a broad-shouldered security chief in a charcoal tactical uniform, a holstered sidearm at the hip and a ring of glowing master keycards on the belt, striding through the cramped detention block of an orbital antimatter research station in crisis. Crimson emergency strobes pulse along the low riveted ceiling, washing the steel walls in throbbing red; behind, a heavy barred holding-cell door hangs open, a spinning klaxon light flaring, pale haze drifting through the passage. Ahead the corridor opens into a security wing lined with banks of flickering surveillance monitors and warning panels, two other crew members in jumpsuits hurrying past in alarm, white sparks spitting from a damaged junction box overhead and scattering across the deck. Strict centred third-person rear view: the security chief is locked at the exact centre of the frame; the camera tracks from behind and slightly above as the chief moves forward and never rotates around them, and arrow-key look-input turns the chief's heading instead, preserving the rear-view framing. The chief advances with a hard, purposeful stride, boots ringing on the deck plates, head sweeping side to side, as red strobes sweep the scene, steam curls up from floor grilles, and distant figures dart between doorways under the alarms.",
      startRoom: "detention",
      accessibleRooms: [
        "detention",
        "reactor",
        "docking",
        "concourse",
        "admin",
        "sublevel",
        "pod",
      ],
      investigationHint:
        "Master keys and every camera feed are yours — but you're locked in the cell until 11:20. Once out, the cameras and motion logs let you place where almost anyone was.",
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
      imageUrl: "/images/mystery/scenes/operating_room.png",
      fallbackImageUrl: "/images/citadel_approach.png",
      avatarUrl: "/images/mystery/lead_engineer.png",
      prompt:
        "This is a first-person-view video from the perspective of Lead Engineer Theo Lin standing on the central catwalk of the reactor hall aboard Zenith Research Station at 11:30 PM. The view is locked at your own eye level; your grease-streaked gloved hands enter the lower frame as you grip the railing and raise a glowing diagnostic tablet. Ahead, a towering antimatter containment column blazes blue-white inside spinning magnetic rings, coolant manifolds venting roaring steam, warning panels flashing red. OTHER CREW ARE CLEARLY VISIBLE THROUGHOUT THE HALL: across the walkway a chief scientist in a white lab coat studies a floating holographic readout; down by the containment safety console a figure in a dark environment suit works at the panel and keeps glancing nervously over one shoulder; a secretary in office attire hurries along a lower gantry clutching a data pad. The world is utterly SILENT — you are profoundly deaf, so their mouths move and alarm strobes pulse but you hear nothing. First-person camera behavior: the camera stays at your head height; WASD moves your body (W steps forward along the catwalk, S back, A and D strafe along the railing); arrow keys turn your head and gaze (left and right to watch the other crew and the safety console, up and down to the containment column or your tablet). You move forward slowly, eyes fixed on the figures working around the reactor, watching exactly what they do near the console.",
      startRoom: "reactor",
      accessibleRooms: ["reactor", "sublevel", "lab"],
      investigationHint:
        "Only you can read the reactor logs — see exactly when the safeties died and whose credential did it. But you're deaf: alarms, footsteps and arguments pass you by.",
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
      imageUrl: "/images/mystery/scenes/common-area.png",
      fallbackImageUrl: "/images/storm_crossing.png",
      avatarUrl: "/images/mystery/janitor.png",
      prompt:
        "This is a first-person-view video from the perspective of Olund Pratt, the station janitor, pushing a wheeled cleaning cart down a long dim service corridor of Zenith Research Station at 11:40 PM. The view is at your eye level; your hands rest on the cart handle in the lower frame. The corridor is lined with MULTIPLE DOORS — a storeroom, a maintenance hatch, a low vent grate, and a clearly marked BATHROOM door glowing with a restroom sign halfway down on the right. Pipes sweat overhead, utility lights flicker, and through a half-open door further along you glimpse a uniformed crew member hurrying past. You are invisible — nobody gives the janitor a second glance. First-person camera behavior: the camera stays at your eye level; WASD moves your body (W pushes the cart forward down the corridor, S backs up, A and D strafe toward the doors on either side); arrow keys turn your head and gaze (left and right to read the door signs and watch crew pass, up and down to the ceiling vents or the floor). You move forward slowly and quietly past the doors, free to stop at any of them — especially the glowing bathroom door — and look inside without ever being noticed.",
      startRoom: "vents",
      accessibleRooms: ["vents", "sublevel", "reactor", "concourse", "admin"],
      investigationHint:
        "Invisible and ignored, you can drift down the corridors and slip into any room — even push open the bathroom door — and watch what crew do when they think no one is looking. But sealed terminals are gibberish to you.",
      interactions: [
        {
          id: "bathroom",
          label: "Open the bathroom door",
          icon: "🚪",
          prompt:
            "This is a first-person-view video from the perspective of Olund Pratt, the station janitor, slowly easing open the bathroom door in a side corridor of Zenith Research Station. The view is at your eye level; your hand enters the lower frame pushing the door inward. Through the widening gap you see a cramped white-tiled washroom: at the sink stands a man in an immaculate navy suit — the VIP guest — hunched over the basin, frantically scrubbing dark red blood from his hands and shirt cuffs, the water running pink down the drain. He breathes hard, shoulders tense, and keeps glancing nervously at the fogged mirror and the door. A smear of blood marks the white edge of the sink. First-person camera behavior: the camera stays at your eye level in the doorway; WASD moves your body (W steps quietly into the washroom, S backs out into the corridor, A and D shift along the wall); arrow keys turn your head and gaze (left and right to scan the stalls and the door, up and down to the fogged mirror or the bloodied sink). You stay silent and unseen, watching the VIP try to wash the blood away.",
          clue: {
            id: "reveal_vip_blood",
            storyTime: "11:42",
            title: "VIP guest washing blood from his hands",
            detail:
              "You ease the bathroom door open and catch Cassian Voss hunched over the sink, frantically scrubbing dark red blood from his hands and shirt cuffs, the water running pink. He breathes hard and keeps glancing at the door — he has no idea you are watching.",
            location: "Corridor Bathroom",
            perceivableBy: ["janitor"],
            reason:
              "Only the unseen janitor could ease that door open without being noticed.",
            kind: "event",
          },
        },
      ],
    },
    {
      id: "vip_guest",
      name: "The VIP Guest",
      crewName: "Cassian Voss",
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
      imageUrl: "/images/mystery/scenes/common-area.png",
      fallbackImageUrl: "/images/misted_kingdom.png",
      avatarUrl: "/images/mystery/vip_guest.png",
      prompt:
        "This is a first-person-view video from the perspective of Dr. Cassian Voss, a corporate VIP guest, standing at the edge of the gleaming executive concourse of Zenith Research Station at 11:20 PM. The view is locked at your own eye level; your hand occasionally enters the lower frame adjusting your visitor's lanyard. A panoramic window shows a ringed planet turning slowly below, washing the floor in pale blue. OTHER CREW ARE CLEARLY VISIBLE AROUND YOU: ahead in a glass conference pod, a chief scientist in a white coat and two other crew argue heatedly around a holographic table of red readouts, jabbing fingers at the data; outside the pod a uniformed security chief strides past heading toward the docking ring; a flustered secretary rushes by clutching files. Deferential staff with tablets nod as you pass. First-person camera behavior: the camera stays at your head height; WASD moves your body (W walks forward across the concourse, S back, A and D strafe sideways); arrow keys turn your head and gaze (left and right to watch the arguing crew in the pod or the chief passing by, up and down to the great window or the signage). Everyone speaks freely in your presence. You move forward unhurried, watching the crew around you and listening to every word they say.",
      startRoom: "concourse",
      accessibleRooms: ["concourse", "reactor", "admin"],
      investigationHint:
        "Everyone confides in you and every restricted meeting is open to you — so you hear what's said. But you don't know the station, so you'll need others to pin down the rooms.",
    },
    {
      id: "secretary",
      name: "The Station Secretary",
      crewName: "Iris Kane",
      shortName: "Secretary",
      icon: "📋",
      accent: "rose",
      advantage:
        "Access to ALL personnel files, schedules, and retinal-scan records — the entire administrative database.",
      blindSpot:
        "Overworked and distracted — constantly pulled away to handle administrative emergencies.",
      model: "lingbot",
      spawnNote:
        "You manage the station's paper trail — every credential, every scan, every schedule passes through your terminal. And tonight, one of them is a lie.",
      imageUrl: "/images/mystery/scenes/image.png",
      fallbackImageUrl: "/images/spring_valley.png",
      avatarUrl: "",
      prompt:
        "This is a first-person-view video from the perspective of Iris Kane, the station secretary, hurrying down a long, dim operations corridor of Zenith Research Station at 11:32 PM, pulled away from her desk. The view is locked at your own eye level; your hands enter the lower frame clutching a glowing data pad. The narrow corridor runs straight ahead, its riveted steel walls lined with dark sealed panels and dead status screens, amber strobes pulsing faintly along the low ceiling. At the very end of the passage, the ONLY door in the whole corridor glows: a single lit doorway to the operator control room, soft blue light spilling from its small window onto the deck plates. There are no other doors, no side passages and no other crew anywhere — just you and that one lit door at the far end of the empty hall. First-person camera behavior: the camera stays at your head height; WASD moves your body (W walks forward down the corridor toward the lit door, S backs up, A and D strafe along the walls); arrow keys turn your head and gaze (left and right along the dim walls, up and down to the ceiling strobes or your data pad). You move forward down the empty corridor toward the single glowing door waiting at the end.",
      startRoom: "admin",
      accessibleRooms: ["admin", "reactor", "pod"],
      investigationHint:
        "Every credential, schedule and retinal-scan record passes through your terminal — the whole paper trail is yours to read. But you're forever pulled away by admin emergencies. Dive here to uncover the darkest truth of the night.",
      interactions: [
        {
          id: "operator_room",
          label: "Go through the door",
          icon: "🚪",
          prompt:
            "This is a first-person-view video from the perspective of Iris Kane, the station secretary, slowly easing open the single door at the end of the corridor and looking into the dim operator control room of Zenith Research Station. The view is at your eye level; your hand enters the lower frame pushing the door inward. Through the widening gap you see the operator room: banks of dark control consoles, and alone at the central desk a man in a white medical coat — Dr. Marcus Vale, the chief scientist — hunched over a glowing open laptop, its pale light underlighting his face. His fingers move fast across the keys as he scrolls through cascading station data and drags file after file into a delete queue, wiping records line by line; he pauses to glance over his shoulder toward the door, then bends back to the screen. A cold blue glow from the containment readouts washes the room. First-person camera behavior: the camera stays at your eye level in the doorway; WASD moves your body (W steps quietly into the operator room, S backs out into the corridor, A and D shift along the wall); arrow keys turn your head and gaze (left and right across the consoles and the door, up and down to the ceiling screens or the laptop). You stay silent in the doorway, watching Dr. Vale work alone at the laptop.",
          imageUrl: "/images/mystery/scenes/operating_room.png",
          talkLabel: "Speak to the doctor",
          dialogue: [
            {
              speaker: "Iris Kane",
              text: "Who are you? What are you doing in here?",
              self: true,
            },
            {
              speaker: "Dr. Marcus Vale",
              text: "You should not have come here.",
              self: false,
            },
          ],
          clue: {
            id: "reveal_scientist_laptop",
            storyTime: "11:33",
            title: "Dr. Vale alone at a laptop, wiping records",
            detail:
              "You ease the corridor's one door open and catch Dr. Marcus Vale alone in the operator room, hunched over an open laptop — scrolling through station data and deleting files line by line, glancing over his shoulder as he works. He has no idea you are watching.",
            location: "Operator Control Room",
            perceivableBy: ["secretary"],
            reason:
              "Only the secretary, pulled down the operations corridor, opens that one door and catches Vale alone at the laptop.",
            kind: "event",
          },
        },
      ],
    },
    {
      id: "chief_scientist",
      name: "The Chief Scientist",
      crewName: "Dr. Marcus Vale",
      shortName: "Scientist",
      icon: "🔬",
      accent: "indigo",
      advantage:
        "Knows the true nature of every experiment; override access to research terminals and classified test data.",
      blindSpot:
        "Arrogant and dismissive of non-science crew — ignores social cues and the people around him.",
      model: "lingbot",
      spawnNote:
        "You understand the reactor better than anyone alive — its promise, and its peril.",
      imageUrl: "/images/mystery/scenes/operating_room.png",
      fallbackImageUrl: "/images/misted_kingdom.png",
      avatarUrl: "/images/mystery/medic.png",
      prompt:
        "This is a first-person-view video from the perspective of Dr. Marcus Vale, the chief scientist, in the sealed research lab of Zenith Research Station at 11:30 PM. The view is locked at your own eye level; your white lab-coat sleeves and a research tablet enter the lower frame as you review streams of classified test data. Gleaming benches stretch ahead with holographic data projections hovering above them; glowing antimatter containment chambers pulse with cold blue light. OTHER CREW ARE CLEARLY VISIBLE: at the far bench a lab technician in scrubs runs samples under the analysis lights; through a glass partition a lead engineer in a grey jumpsuit passes along the corridor toward the reactor; a secretary in office attire appears at the lab's outer terminal requesting your test data. First-person camera behavior: the camera stays at your head height; WASD moves your body (W strides forward between the benches, S back, A and D strafe along the equipment); arrow keys turn your head and gaze (left and right to the technician and the figures beyond the glass, up and down to the floating data or your tablet). You move forward with confident authority, absorbed in the numbers but watching exactly who passes your lab and when.",
      startRoom: "lab",
      accessibleRooms: ["lab", "reactor", "sublevel"],
      investigationHint:
        "You alone know what the experiments really were, and you can override the research terminals. But your arrogance blinds you to the crew moving around you.",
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
      title: "Cassian Voss was in the board meeting",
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
      id: "alibi_scientist",
      storyTime: "11:40",
      title: "Dr. Vale was sealed in the research lab",
      detail:
        "At 11:40, the Chief Scientist was running critical antimatter stability tests in the isolated research lab — security logs and experiment timestamps confirm he was sealed inside during the whole window.",
      location: "Research Lab",
      perceivableBy: ["chief_scientist", "security_chief"],
      reason:
        "The Scientist knows his own work schedule; the Security Chief can verify the lab access logs and sealed-room protocol.",
      kind: "alibi",
      aboutHostId: "chief_scientist",
      whereabouts: "Research lab (sealed during tests)",
      clears: true,
    },
    {
      id: "alibi_secretary_broken",
      storyTime: "11:35",
      title: "The Secretary's emergency was a lie",
      detail:
        "Iris Kane claimed she was rushing to an administrative emergency at 11:35 — but system records show NO urgent request was ever filed. The alert was triggered from her own terminal and cancelled two minutes later. It cleared the reactor hall of witnesses.",
      location: "Administrative Terminal / Alert System",
      perceivableBy: ["secretary", "lead_engineer"],
      reason:
        "The Secretary's own records expose it; the Engineer can read the alert-system log (he couldn't hear it, but the log doesn't lie).",
      kind: "alibi",
      aboutHostId: "secretary",
      whereabouts: '"Responding to an emergency" — FAKED',
      clears: false,
    },
    // ── Means · motive · premeditation (corroboration) ───────────────────
    {
      id: "means_retina",
      storyTime: "11:10",
      title: "Theo's retina was cloned from admin records",
      detail:
        "Every crew member's retina is stored in the administrative scan database. At 11:10, Iris Kane ran a 'mandatory record audit' on Theo Lin — and his retinal template was exported from her terminal minutes later. That's the credential that opened the console.",
      location: "Administrative Wing",
      perceivableBy: ["secretary", "lead_engineer"],
      reason:
        "Only the Secretary's database — or the Engineer reading the data-export log — reveals who could copy a retina.",
      kind: "means",
      aboutHostId: "secretary",
    },
    {
      id: "motive_coverup",
      storyTime: "11:20",
      title: "The reactor was poisoning the crew",
      detail:
        "Sealed files show the antimatter tests were causing radiation sickness across the crew. The corporation ordered the data buried. Iris Kane had flagged it for weeks — and been ignored.",
      location: "Sealed Personnel Files",
      perceivableBy: ["secretary", "vip_guest"],
      reason:
        "The Secretary archived the files; the VIP, a corporate observer, holds the order to bury them.",
      kind: "motive",
      aboutHostId: "secretary",
    },
    {
      id: "premed_pod",
      storyTime: "11:50",
      title: "The escape pod was prepped for one",
      detail:
        "The escape pod was fueled and primed for a single occupant, its launch sequence (8-4-2-7-1-9) keyed to Iris Kane's biometric. She always meant to be the only survivor.",
      location: "Escape Pod Bay",
      perceivableBy: ["secretary"],
      reason:
        "Only by daring to inhabit the saboteur herself do you find the prepped pod — and the launch code.",
      kind: "premeditation",
      aboutHostId: "secretary",
    },
  ],
  solution: {
    saboteurId: "secretary",
    deviceLocation: "Reactor Containment Console — manual safety override",
    passcode: "842719",
    motive:
      "The reactor's antimatter tests were poisoning the crew; the corporation ordered it buried. Iris Kane chose to end it — and erase the evidence — by triggering the breach, planning to be the only one to escape.",
    explanation:
      "Iris Kane, the Station Secretary. She cloned Theo Lin's retina from the admin scan database during an 11:10 'record audit', faked an administrative emergency at 11:35 to clear the reactor hall, then used the cloned credential to switch off the safeties at 11:40 — framing the Engineer. Every other crew member has a confirmed alibi for 11:40; only Iris's was a lie. Motive: the reactor was killing the crew and the truth was being buried. Her escape pod was prepped for one.",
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

/** Look up a room by id within a case. */
export function findRoom(
  caseData: MysteryCase,
  id: string | null | undefined,
): Room | null {
  if (!id) return null;
  return caseData.rooms.find((r) => r.id === id) ?? null;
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
