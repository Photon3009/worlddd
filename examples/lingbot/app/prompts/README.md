# Mystery Prompts Directory

## Structure

```
prompts/
├── {host_id}/              # One directory per host (security_chief, lead_engineer, etc.)
│   ├── timeslots/          # Time-based scene prompts (11:00-12:00 in 10min intervals)
│   │   ├── 11_00-11_10.md
│   │   ├── 11_10-11_20.md
│   │   ├── 11_20-11_30.md
│   │   ├── 11_30-11_40.md
│   │   ├── 11_40-11_50.md  # Critical alibi window
│   │   └── 11_50-12_00.md
│   └── locations/          # Location-specific scene variants
│       ├── gateway.md
│       ├── common_area.md
│       ├── reactor_hall.md
│       ├── medbay.md
│       └── corridors.md
└── scene_builder.ts        # Helper to compose prompts from slots + locations
```

## Time Slots (6 intervals, 10 minutes each)

1. **11:00 - 11:10 PM**: Setup / Initial positions
2. **11:10 - 11:20 PM**: Early clues become visible
3. **11:20 - 11:30 PM**: Mid-loop investigation
4. **11:30 - 11:40 PM**: Tension builds, pre-sabotage
5. **11:40 - 11:50 PM**: **CRITICAL ALIBI WINDOW** (sabotage at 11:40)
6. **11:50 - 12:00 AM**: Final minutes, alarms, collapse

## Host Time-Slot Assignments

### Security Chief (Mara Kade)
- 11:00-11:20: **LOCKED IN BASEMENT CELL** (blind spot)
- 11:20-11:30: Released, checking gateway/cameras
- 11:30-11:40: Patrolling corridors, monitoring feeds
- **11:40-11:50**: **AT DOCKING RING** (alibi location - hull breach alert)
- 11:50-12:00: Rushing back, evacuation protocols

### Lead Engineer (Theo Lin)
- 11:00-11:10: Reactor hall, routine diagnostics
- **11:10-11:20**: Medbay for "checkup" (Medic clones retina here)
- 11:20-11:30: Reviewing system logs in reactor control
- 11:30-11:40: Heading to coolant sub-level (leak alert)
- **11:40-11:50**: **IN COOLANT SUB-LEVEL** (alibi location - fixing leak)
- 11:50-12:00: Emergency shutdown attempts

### Janitor (Olund Pratt)
- 11:00-11:10: Service corridors, cart rounds
- 11:10-11:20: Common area cleaning, eavesdropping
- 11:20-11:30: Vent access preparation
- 11:30-11:40: Entering ventilation system
- **11:40-11:50**: **IN AIR VENTS ABOVE SUB-LEVEL** (alibi location - sees Engineer)
- 11:50-12:00: Escaping through vents as alarms sound

### VIP Guest (Dr. Cassian Voss)
- 11:00-11:10: Being escorted, station tour
- 11:10-11:20: Reviewing sealed files with Medic
- 11:20-11:30: Prep for board meeting
- 11:30-11:40: Entering conference pod
- **11:40-11:50**: **IN BOARD MEETING** (alibi location - recorded, 3 witnesses)
- 11:50-12:00: Meeting interrupted by alarms, confusion

### Station Medic (Dr. Aria Sun) - THE SABOTEUR
- 11:00-11:10: Medbay, reviewing crew vitals
- **11:10-11:20**: Conducting Theo's "checkup" (CLONES RETINA)
- 11:20-11:30: Reviewing sealed radiation files, decision point
- 11:30-11:35: Preparing escape pod (passcode 842719)
- **11:35-11:40**: Triggers fake emergency alarm, clears reactor hall
- **11:40-11:45**: **AT REACTOR CONSOLE** (SABOTAGE - switches off safeties using cloned retina)
- 11:45-11:50: Returns to medbay, destroys evidence
- 11:50-12:00: Pretending to respond to "emergency", heading to escape pod

## Usage

### In Code
```typescript
import { buildScenePrompt } from './prompts/scene_builder';

// Get time-specific prompt for a host
const prompt = buildScenePrompt({
  hostId: 'security_chief',
  timeSlot: '11_40-11_50',  // Critical alibi window
  location: 'docking_ring',   // Where they actually are
  context: {
    discovered: ['sabotage_log', 'alibi_engineer'],
    elapsed: 45  // seconds into loop
  }
});
```

### Prompt Composition Rules
1. **Base**: Host's character description + movement style (rear-view framing)
2. **Time**: Add time-specific positioning and activity
3. **Location**: Layer in environment details
4. **Context**: Add discovered clues as background knowledge
5. **Interactivity**: Include perceivable clue triggers for this time+location

## Key Moments to Capture

### 11:10 PM - Retina Cloning
- **Location**: Medbay
- **Host**: Engineer (being scanned) + Medic (performing scan)
- **Clue**: `means_retina` becomes perceivable here

### 11:35 PM - Fake Emergency Alarm
- **Location**: Medbay / Alarm System
- **Host**: Medic (triggering) + Engineer (can read logs but didn't hear alarm)
- **Clue**: `alibi_medic_broken` starts here

### 11:40 PM - The Sabotage
- **Location**: Reactor Containment Console
- **Host**: Medic (at console, using cloned retina)
- **Clue**: `sabotage_log` timestamp locked to 11:40
- **Alibi Evidence**:
  - Security: At docking ring (VIP witnesses, camera feed)
  - Engineer: In coolant sub-level (Janitor sees from vent)
  - Janitor: In air vents (motion logs + own memory)
  - VIP: In board meeting (recording + 3 witnesses)
  - Medic: Claims "responding to emergency" but was at console

## Scene Builder Implementation

The `scene_builder.ts` will:
1. Load base host prompt (character + movement style)
2. Load time slot markdown (activity + position)
3. Load location markdown (environment details)
4. Check `ZENITH_CASE.clues` for perceivable clues at this time+location+host
5. Compose final prompt with all layers
6. Return structured prompt ready for `setPrompt({ prompt })`

## Prompt Format Template

```markdown
This is a third-person-view video of [HOST CHARACTER DESCRIPTION] at [LOCATION] during [TIME CONTEXT].

[ENVIRONMENT DETAILS from location markdown]

Strict centred third-person rear view: [HOST NAME] is locked at the exact centre of the frame. The camera tracks them from behind and slightly above as they move forward and never rotates around them; arrow-key look-input turns their heading instead, preserving the rear-view framing.

[TIME-SPECIFIC ACTIVITY from time slot markdown]

[INTERACTIVE ELEMENTS: visible clues, NPCs, perceivable evidence at this moment]
```

## Next Steps

1. ✅ Create gateway prompt for Security Chief
2. ⏳ Create 6 time-slot prompts per host (30 total)
3. ⏳ Create location-specific variants (gateway, reactor_hall, medbay, etc.)
4. ⏳ Build scene_builder.ts to compose prompts dynamically
5. ⏳ Integrate with MysteryStage component to swap prompts during loop
