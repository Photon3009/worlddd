# Prompt System Usage Guide

## Overview

The prompt directory system dynamically composes scene prompts based on:
1. **Time Slot** (10-minute intervals from 11:00 PM to midnight)
2. **Location** (where the character is)
3. **Discovered Clues** (what the player knows)
4. **Elapsed Time** (for fine-grained timing)

## Directory Structure

```
app/prompts/
├── README.md                    # System overview
├── USAGE.md                     # This file
├── character_roster_update.md   # Updated 6-person crew (Secretary replaces Medic)
├── scene_builder.ts             # Dynamic prompt composition engine
│
├── security_chief/
│   ├── timeslots/               # ✅ COMPLETE (6 files)
│   │   ├── 11_00-11_10.md      # Locked in cell
│   │   ├── 11_10-11_20.md      # Still locked, final minutes
│   │   ├── 11_20-11_30.md      # Released, checking gateway
│   │   ├── 11_30-11_40.md      # Patrol, receives hull breach alert
│   │   ├── 11_40-11_50.md      # AT DOCKING RING (alibi location)
│   │   └── 11_50-12_00.md      # Racing back, discovers clues
│   │
│   └── gateway/                 # ✅ Location-specific
│       └── base.md              # Gateway checkpoint detailed prompt
│
├── lead_engineer/               # ⏳ TODO
│   └── timeslots/
├── janitor/                     # ⏳ TODO
│   └── timeslots/
├── vip_guest/                   # ⏳ TODO
│   └── timeslots/
├── secretary/                   # ⏳ TODO (NEW - replaces medic)
│   └── timeslots/
└── chief_scientist/             # ⏳ TODO (NEW)
    └── timeslots/
```

## Time Slot Breakdown

| Slot | Time Range | Story Focus |
|------|------------|-------------|
| `11_00-11_10` | 11:00-11:10 PM | Setup, initial positions |
| `11_10-11_20` | 11:10-11:20 PM | Early clues, retina cloning happens |
| `11_20-11_30` | 11:20-11:30 PM | Investigation phase |
| `11_30-11_40` | 11:30-11:40 PM | Pre-sabotage tension |
| **`11_40-11_50`** | **11:40-11:50 PM** | **CRITICAL ALIBI WINDOW** |
| `11_50-12_00` | 11:50-12:00 AM | Final minutes, loop collapse |

## How to Use in Code

### 1. Basic Usage - Get Prompt for Time Slot

```typescript
import { buildScenePrompt } from './prompts/scene_builder';

const prompt = await buildScenePrompt({
  hostId: 'security_chief',
  timeSlot: '11_40-11_50'
});

// Use with LingBot
await setPrompt({ prompt });
```

### 2. Dynamic Prompts During Loop

```typescript
import { updateScenePromptForElapsed } from './prompts/scene_builder';

// In MysteryStage component
useEffect(() => {
  const updatePrompt = async () => {
    const prompt = await updateScenePromptForElapsed(
      host.id,           // e.g., 'security_chief'
      elapsed,           // seconds elapsed (0-90)
      LOOP_SECONDS,      // total loop duration (90)
      discovered         // Set of discovered clue IDs
    );

    // Only update if prompt changed (prevent re-renders)
    if (prompt !== currentPromptRef.current) {
      currentPromptRef.current = prompt;
      await setPrompt({ prompt });
    }
  };

  updatePrompt();
}, [elapsed, host.id, discovered]);
```

### 3. Preload Prompts (Performance Optimization)

```typescript
import { preloadHostPrompts } from './prompts/scene_builder';

// When user selects a host in Lobby
const onHostSelected = async (hostId: string) => {
  // Preload all 6 time-slotted prompts into memory
  const prompts = await preloadHostPrompts(hostId);

  // Store in state for instant access during loop
  setPreloadedPrompts(prompts);
};

// During loop, use preloaded prompts
const currentSlot = getTimeSlotForElapsed(elapsed, LOOP_SECONDS);
const prompt = preloadedPrompts.get(currentSlot);
```

### 4. Get Current Time Slot

```typescript
import { getTimeSlotForElapsed, getTimeSlotForMinute } from './prompts/scene_builder';

// From elapsed seconds
const slot = getTimeSlotForElapsed(45, 90);  
// → '11_40-11_50' (45s / 90s = 50% = 30 story minutes)

// From story minutes directly
const slot2 = getTimeSlotForMinute(42);
// → '11_40-11_50' (42 minutes after 11:00 PM)
```

## Integration with MysteryStage

### Current Implementation (Static Prompt)

```typescript
// app/components/mystery/MysteryStage.tsx - lines 94-112
useEffect(() => {
  if (status !== "ready" || startedOnceRef.current) return;
  startedOnceRef.current = true;
  (async () => {
    const blob = await fetch(host.imageUrl).then((r) => r.blob());
    const ref = await uploadFile(blob, { name: `${host.id}.jpg` });
    await setImage({ image: ref });
    await setPrompt({ prompt: host.prompt });  // ← STATIC PROMPT
    await start();
  })();
}, [status, host]);
```

### Proposed Enhancement (Dynamic Time-Slotted Prompts)

```typescript
// app/components/mystery/MysteryStage.tsx - ENHANCED VERSION

const [currentPrompt, setCurrentPrompt] = useState<string | null>(null);
const currentPromptRef = useRef<string | null>(null);

// Auto-start scene with initial prompt (11:00-11:10)
useEffect(() => {
  if (status !== "ready" || startedOnceRef.current) return;
  startedOnceRef.current = true;
  (async () => {
    const blob = await fetch(host.imageUrl).then((r) => r.blob());
    const ref = await uploadFile(blob, { name: `${host.id}.jpg` });
    await setImage({ image: ref });

    // Use initial time slot prompt
    const initialPrompt = await buildScenePrompt({
      hostId: host.id,
      timeSlot: '11_00-11_10',
      discovered: new Set()  // No clues discovered yet
    });
    currentPromptRef.current = initialPrompt;

    await setPrompt({ prompt: initialPrompt });
    await start();
  })();
}, [status, host]);

// Update prompt as time progresses through loop
useEffect(() => {
  if (status !== "ready" || !snapshot?.started) return;

  const updatePrompt = async () => {
    const storyMin = (elapsed / LOOP_SECONDS) * 60;
    const timeSlot = getTimeSlotForMinute(storyMin);

    const newPrompt = await buildScenePrompt({
      hostId: host.id,
      timeSlot,
      discovered: discoveredRef.current,
      elapsed,
      storyMinutes: storyMin
    });

    // Only call setPrompt if prompt content changed
    if (newPrompt !== currentPromptRef.current) {
      console.log(`[MysteryStage] Updating prompt to ${timeSlot}`);
      currentPromptRef.current = newPrompt;
      await setPrompt({ prompt: newPrompt });
    }
  };

  updatePrompt();
}, [elapsed, status, snapshot?.started, host.id]);
```

## Prompt Format Standards

All time-slotted prompts follow this structure:

```markdown
# {Host Name} - {Time Range}

## Time Context
Brief description of what's happening this slot

## Scene Prompt
This is a third-person-view video of [CHARACTER DESCRIPTION] at [LOCATION] during [TIME CONTEXT].

[ENVIRONMENT DETAILS]

**Strict centred third-person rear view**: [CHARACTER] is locked at the exact centre of the frame. The camera tracks them from behind and slightly above as they move forward and never rotates around them; arrow-key look-input turns their heading instead, preserving the rear-view framing.

[ACTIVITY DESCRIPTION]

## Activity Focus
- Bullet points of what character is doing

## Perceivable Clues
- List of clues that become visible during this slot
- Format: **Clue ID**: `clue_id` - Description

## Story Implications
- What this moment means for the mystery
- How it connects to other characters' timelines

## Interactive Elements
- What the player can see/do
- Dialogue snippets if NPCs present

## Transition Cue
How this slot connects to the next (optional)
```

## Character Roster (Updated)

| Character | ID | Alibi at 11:40 | Status |
|-----------|----|--------------|----|
| Security Chief | `security_chief` | Docking ring | ✅ Cleared |
| Lead Engineer | `lead_engineer` | Coolant sub-level | ✅ Cleared |
| Janitor | `janitor` | Air vents | ✅ Cleared |
| VIP Guest | `vip_guest` | Board meeting | ✅ Cleared |
| Chief Scientist | `chief_scientist` | Laboratory | ✅ Cleared (NEW) |
| **Secretary** | **`secretary`** | **"Admin work" (FAKE)** | ✗ **SABOTEUR** (NEW) |

## Next Steps

### Immediate (Complete Security Chief)
- ✅ Security Chief timeslots (6/6 complete)
- ✅ Gateway location prompt (complete)
- ⏳ Other locations: docking_ring, corridors, reactor_hall

### Phase 2 (Other Characters)
- ⏳ Lead Engineer timeslots (0/6)
- ⏳ Janitor timeslots (0/6)
- ⏳ VIP Guest timeslots (0/6)
- ⏳ Secretary timeslots (0/6) - NEW
- ⏳ Chief Scientist timeslots (0/6) - NEW

### Phase 3 (Integration)
- ⏳ Update mystery.ts with new character roster
- ⏳ Integrate scene_builder into MysteryStage component
- ⏳ Test dynamic prompt switching during loop
- ⏳ Add location-specific prompts for all areas

### Phase 4 (Polish)
- ⏳ Add environmental sound cues to prompts
- ⏳ Add NPC interaction hints
- ⏳ Add "perception advantage" notes (what each host uniquely sees)

## Testing the System

```bash
# Start the dev server
make dev

# Navigate to mystery page
open http://localhost:3005/mystery

# Test flow:
1. Select Security Chief
2. Click "Dive"
3. Watch as prompts change every 10 story minutes
4. At 11:40 (real-world 60s), should transition to docking ring prompt
5. At 11:50 (real-world 75s), should transition to final minutes prompt
6. At midnight (real-world 90s), loop collapses
```

## Troubleshooting

### Prompts not updating during loop
- Check `elapsed` state is incrementing
- Verify `getTimeSlotForElapsed` calculation
- Console log current time slot on each update
- Ensure `setPrompt` is being called

### Missing prompt files
- Check file paths match `hostId/timeslots/{slot}.md`
- Verify markdown files have `## Scene Prompt` section
- Fallback will use `host.prompt` from mystery.ts

### Clue context not appearing
- Ensure `discovered` Set includes clue IDs
- Check clue `perceivableBy` array includes current hostId
- Verify clue `storyTime` is within current time slot

## Example: Complete Security Chief Flow

```typescript
// User selects Security Chief in Lobby
// → Dive button clicked
// → MysteryStage mounts with host = security_chief

// 11:00 PM (elapsed 0s):
Prompt: "...trapped in the dim basement holding cell..."
Location: Basement cell
Activity: Pacing, checking countdown timer

// 11:10 PM (elapsed 15s):
Prompt: "...still trapped but countdown under 10 minutes..."
Location: Basement cell
Activity: Standing vigil, preparing for release

// 11:20 PM (elapsed 30s):
Prompt: "...striding through corridors toward Gateway..."
Location: Main corridor → Gateway
Activity: Reviewing motion logs, establishing control

// 11:30 PM (elapsed 45s):
Prompt: "...patrolling with heightened awareness..."
Location: Corridor junctions
Activity: Checking cameras, receives hull breach alert at 11:38

// 11:40 PM (elapsed 60s): ← CRITICAL WINDOW
Prompt: "...working at docking ring hull breach..."
Location: Docking ring - far section Gamma-7
Activity: Sealing breach (ALIBI LOCATION)

// 11:50 PM (elapsed 75s):
Prompt: "...sprinting back through chaotic corridors..."
Location: Running toward reactor zone
Activity: Discovering sabotage, piecing together clues

// 12:00 AM (elapsed 90s):
Loop collapses → White flash → Return to Lobby
```

## API Reference

### `buildScenePrompt(context: SceneContext): Promise<string>`
Composes a complete scene prompt from time slot + location + context.

**Parameters**:
- `hostId`: Character identifier
- `timeSlot`: One of 6 time slots
- `location?`: Optional location override
- `discovered?`: Set of discovered clue IDs
- `elapsed?`: Real-world seconds elapsed
- `storyMinutes?`: In-story minutes (0-60)

**Returns**: Composed prompt string ready for `setPrompt()`

### `getTimeSlotForElapsed(elapsed, loopSeconds): TimeSlot`
Converts real-world elapsed seconds to appropriate time slot.

### `getTimeSlotForMinute(minute): TimeSlot`
Converts story minute (0-60) to appropriate time slot.

### `preloadHostPrompts(hostId): Promise<Map<TimeSlot, string>>`
Loads all 6 time-slotted prompts for a host into memory.

### `updateScenePromptForElapsed(hostId, elapsed, loopSeconds, discovered): Promise<string>`
One-shot function to get current prompt based on elapsed time.
