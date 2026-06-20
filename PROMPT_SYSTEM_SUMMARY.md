# Mystery Prompt System - Implementation Summary

## What Was Built

### 1. **Prompt Directory Structure** ✅
Located at: `examples/lingbot/app/prompts/`

```
prompts/
├── README.md                    # System overview and structure
├── USAGE.md                     # Complete usage guide with API reference
├── character_roster_update.md   # Updated 6-person crew roster
├── scene_builder.ts             # Dynamic prompt composition engine
│
└── security_chief/              # ✅ COMPLETE (example implementation)
    ├── timeslots/               # 6 time-slotted prompts
    │   ├── 11_00-11_10.md      # Locked in basement cell
    │   ├── 11_10-11_20.md      # Still locked, countdown under 10min
    │   ├── 11_20-11_30.md      # Released, checking gateway/cameras
    │   ├── 11_30-11_40.md      # Patrol, receives hull breach alert
    │   ├── 11_40-11_50.md      # At docking ring (ALIBI LOCATION)
    │   └── 11_50-12_00.md      # Racing back, discovering clues
    │
    └── gateway/
        └── base.md              # Gateway checkpoint detailed prompt
```

### 2. **Character Roster Updates** ✅

**Original 5 Characters**:
- Security Chief (Mara Kade) 🛡️
- Lead Engineer (Theo Lin) 🔧  
- Janitor (Olund Pratt) 🧹
- VIP Guest (Dr. Cassian Voss) 🎩
- ~~Medic (Dr. Aria Sun)~~ 🩺 ← **REMOVED**

**Updated 6 Characters**:
- Security Chief (Mara Kade) 🛡️ - Same
- Lead Engineer (Theo Lin) 🔧 - Same
- Janitor (Olund Pratt) 🧹 - Same
- VIP Guest (Dr. Cassian Voss) 🎩 - Same
- **Secretary (Iris Kane)** 📋 - **NEW - THE SABOTEUR**
- **Chief Scientist (Dr. Marcus Vale)** 🔬 - **NEW**

### 3. **Scene Builder System** ✅

**File**: `app/prompts/scene_builder.ts`

**Key Functions**:
```typescript
// Main composition function
buildScenePrompt(context: SceneContext): Promise<string>

// Time conversion utilities
getTimeSlotForElapsed(elapsed, loopSeconds): TimeSlot
getTimeSlotForMinute(minute): TimeSlot

// Performance optimization
preloadHostPrompts(hostId): Promise<Map<TimeSlot, string>>

// One-shot updater
updateScenePromptForElapsed(hostId, elapsed, loopSeconds, discovered): Promise<string>
```

---

## How It Works

### Time-Slotted Prompts (6 Slots × 10 Minutes Each)

| Real Time | Story Time | Slot Name | Purpose |
|-----------|------------|-----------|---------|
| 0-15s | 11:00-11:10 PM | `11_00-11_10` | Setup, initial positions |
| 15-30s | 11:10-11:20 PM | `11_10-11_20` | Early clues, retina cloning |
| 30-45s | 11:20-11:30 PM | `11_20-11_30` | Investigation phase |
| 45-60s | 11:30-11:40 PM | `11_30-11_40` | Pre-sabotage tension |
| **60-75s** | **11:40-11:50 PM** | **`11_40-11_50`** | **CRITICAL ALIBI WINDOW** |
| 75-90s | 11:50-12:00 AM | `11_50-12_00` | Final minutes, loop collapse |

### Dynamic Prompt Composition

1. **Base Prompt**: Loaded from `{hostId}/timeslots/{slot}.md`
2. **Location Details**: Optional overlay from `{hostId}/locations/{location}.md`
3. **Clue Context**: Auto-appended based on `discovered` Set
4. **Real-time Updates**: Prompts change as loop progresses

### Example Flow (Security Chief)

```
[LOOP START - 0 seconds elapsed]
Time Slot: 11_00-11_10
Prompt: "...trapped in basement holding cell..."
Location: Basement cell
Clues: NONE (blind spot active)

[15 seconds elapsed]
Time Slot: 11_10-11_20
Prompt: "...countdown under 10 minutes..."
Location: Still in cell
Clues: NONE (still locked)

[30 seconds elapsed]
Time Slot: 11_20-11_30
Prompt: "...striding toward Gateway checkpoint..."
Location: Main corridor → Gateway
Clues: Gateway motion logs, camera feeds
Discovered: alibi_janitor (partial), alibi_vip (partial)

[45 seconds elapsed]
Time Slot: 11_30-11_40
Prompt: "...patrolling with heightened alert..."
Location: Corridor junctions
Event at 11:38: Hull breach alert received
Action: Chief pivots toward docking ring

[60 seconds elapsed] ← CRITICAL WINDOW
Time Slot: 11_40-11_50
Prompt: "...working at docking ring hull breach..."
Location: Docking ring - far section Gamma-7
Clues: alibi_security (chief's own alibi confirmed)
       VIP witness corroboration
       Camera feed timestamp evidence
Activity: Sealing hull breach (PHYSICAL PROOF of location)

[75 seconds elapsed]
Time Slot: 11_50-12_00
Prompt: "...sprinting back through chaotic station..."
Location: Racing toward reactor zone
Clues: sabotage_log (at console)
       alibi_engineer (Janitor confirms Theo was in sub-level)
       premed_pod (escape pod keyed to Secretary)
Realization: Secretary is the saboteur

[90 seconds elapsed]
MIDNIGHT - Loop collapses
White flash → Return to Lobby
```

---

## Updated Mystery Solution

### The Crime
**11:40 PM**: Reactor safeties manually disabled using cloned retinal scan

### The Saboteur
**Iris Kane (Secretary)**

### How She Did It
1. **11:10 PM**: Cloned Engineer Theo Lin's retinal scan from administrative personnel database
2. **11:35-11:40 PM**: Claimed to be "processing emergency personnel reports" (FAKE alibi)
3. **11:40 PM**: Used cloned retina at reactor console to disable safeties
4. **11:45 PM**: Returned to admin office, destroyed evidence
5. **Pre-planned**: Escape pod 04 pre-fueled and keyed to her biometric (passcode 842719)

### The Alibis (5 Cleared, 1 Fake)

| Character | Location at 11:40 | Proof | Status |
|-----------|------------------|-------|--------|
| **Security Chief** | Docking ring | Camera CAM-12 + VIP witness + hull repair logs | ✅ CLEARED |
| **Lead Engineer** | Coolant sub-level | Janitor eyewitness from air vent above | ✅ CLEARED |
| **Janitor** | Air vents | Motion sensor logs + own memory | ✅ CLEARED |
| **VIP Guest** | Board meeting | Recording + 3 witnesses + timestamps | ✅ CLEARED |
| **Chief Scientist** | Laboratory | Automated experiment logs (continuous data entries) | ✅ CLEARED |
| **Secretary** | ~~"Admin office"~~ | ❌ Admin logs show NO reports filed 11:35-11:45 | ✗ **GUILTY** |

### The Evidence Chain
1. **Sabotage Log**: Engineer/Scientist see Theo's credential used at 11:40
2. **Framed Engineer**: Janitor sees Theo in sub-level (proves retina cloned, not Theo himself)
3. **Means**: Secretary/Scientist see retinal file accessed from admin database at 11:10
4. **Fake Alibi**: Engineer's alarm logs + Secretary's own admin logs prove NO emergency reports filed
5. **Motive**: Secretary/Scientist/VIP see radiation poisoning data + corporate coverup order
6. **Premeditation**: Secretary's escape pod found pre-fueled, solo-keyed (only Security can find this late)

---

## Integration Guide

### Step 1: Install Dependencies (Already Done)
```bash
make install  # Installs @reactor-team/js-sdk 2.12.0
```

### Step 2: Use Scene Builder in MysteryStage

**Current code** (`app/components/mystery/MysteryStage.tsx` line 106):
```typescript
await setPrompt({ prompt: host.prompt }); // Static prompt from mystery.ts
```

**Enhanced version**:
```typescript
import { buildScenePrompt, getTimeSlotForElapsed } from '../prompts/scene_builder';

// Initial prompt on session start
const initialPrompt = await buildScenePrompt({
  hostId: host.id,
  timeSlot: '11_00-11_10'
});
await setPrompt({ prompt: initialPrompt });

// Update prompt as time progresses (add this useEffect)
useEffect(() => {
  if (!live) return;

  const updatePrompt = async () => {
    const storyMin = (elapsed / LOOP_SECONDS) * 60;
    const timeSlot = getTimeSlotForElapsed(elapsed, LOOP_SECONDS);

    const newPrompt = await buildScenePrompt({
      hostId: host.id,
      timeSlot,
      discovered: discoveredRef.current,
      elapsed,
      storyMinutes: storyMin
    });

    if (newPrompt !== currentPromptRef.current) {
      currentPromptRef.current = newPrompt;
      await setPrompt({ prompt: newPrompt });
    }
  };

  updatePrompt();
}, [elapsed, live]);
```

### Step 3: Update mystery.ts with New Characters

**File**: `app/lib/mystery.ts`

1. Change `medic` object → `secretary` object
2. Add new `chief_scientist` object
3. Update `ZENITH_CASE.solution.saboteurId` from `"medic"` to `"secretary"`
4. Update clue `perceivableBy` arrays to reference `secretary` and `chief_scientist`

### Step 4: Create Remaining Time-Slotted Prompts

**TODO**: Create 6 time slots for each of 5 remaining characters:
- `lead_engineer/timeslots/` (0/6)
- `janitor/timeslots/` (0/6)
- `vip_guest/timeslots/` (0/6)
- `secretary/timeslots/` (0/6)
- `chief_scientist/timeslots/` (0/6)

**Total**: 30 prompt files (6 files × 5 characters)

---

## Gateway Scene (Security Chief Helps Others Enter)

**Location**: `app/prompts/security_chief/gateway/base.md`

### What It Shows
Security Chief Mara Kade at the main gateway checkpoint, authorizing crew access to common area:

- **Engineer Theo Lin**: Grease-stained jumpsuit, tool harness, granted access
- **Janitor Olund Pratt**: Pushing cleaning cart, routine maintenance access
- **Secretary Iris Kane**: Carrying data pad, hurried, processing admin work
- **Chief Scientist Dr. Marcus Vale**: Reviewing tablet, distracted, research access
- **VIP Dr. Cassian Voss**: Tailored suit, visitor lanyard, formal clearance

### Interactive Elements
- Gateway console shows motion logs (who passed when)
- Camera feeds (overhead surveillance of crew movements)
- Keycard swipe records (Security Chief's master key authorizations)

### Clue Opportunities
- **Motion Sensor Logs**: Show Secretary passed through at 11:33 PM (claimed route to "admin office")
- **Camera Timestamps**: Prove VIP entered conference pod at 11:38 PM
- **Sequential Access**: Shows normal crew patterns vs. suspicious deviations

---

## Files Created

### Documentation
- ✅ `app/prompts/README.md` - System overview
- ✅ `app/prompts/USAGE.md` - Complete usage guide with API reference
- ✅ `app/prompts/character_roster_update.md` - Updated 6-person crew
- ✅ `PROMPT_SYSTEM_SUMMARY.md` - This file

### Code
- ✅ `app/prompts/scene_builder.ts` - Dynamic prompt composition engine (258 lines)

### Security Chief Prompts (Complete)
- ✅ `security_chief/timeslots/11_00-11_10.md` - Locked in cell
- ✅ `security_chief/timeslots/11_10-11_20.md` - Still locked, final minutes
- ✅ `security_chief/timeslots/11_20-11_30.md` - Released, gateway monitoring
- ✅ `security_chief/timeslots/11_30-11_40.md` - Patrol, hull breach alert
- ✅ `security_chief/timeslots/11_40-11_50.md` - Docking ring (alibi)
- ✅ `security_chief/timeslots/11_50-12_00.md` - Final minutes, discoveries
- ✅ `security_chief/gateway/base.md` - Gateway checkpoint details

---

## Next Steps

### Immediate Priority
1. **Test Security Chief Dynamic Prompts**
   - Run `make dev`
   - Select Security Chief in mystery page
   - Verify prompts change at correct time intervals
   - Check console for prompt updates

2. **Update mystery.ts**
   - Replace `medic` with `secretary`
   - Add `chief_scientist`
   - Update solution object
   - Update clue `perceivableBy` arrays

3. **Integrate scene_builder into MysteryStage**
   - Import scene builder functions
   - Replace static `host.prompt` with dynamic `buildScenePrompt()`
   - Add elapsed-based prompt updates

### Phase 2 (Create Remaining Prompts)
4. **Lead Engineer Time Slots** (6 files)
   - 11:00-11:10: Reactor hall diagnostics
   - 11:10-11:20: Medbay "checkup" (retina cloned)
   - 11:20-11:30: Reviewing system logs
   - 11:30-11:40: Heading to coolant sub-level
   - **11:40-11:50**: Coolant sub-level fixing leak (ALIBI)
   - 11:50-12:00: Emergency reactor shutdown attempts

5. **Janitor Time Slots** (6 files)
6. **VIP Guest Time Slots** (6 files)
7. **Secretary Time Slots** (6 files) - THE SABOTEUR
8. **Chief Scientist Time Slots** (6 files)

### Phase 3 (Polish)
9. Location-specific prompts for all areas
10. NPC interaction hints
11. Sound/environmental cues
12. Clue discovery triggers

---

## Testing Commands

```bash
# Start dev server
make dev

# Navigate to mystery page
open http://localhost:3005/mystery

# Test flow
1. Select Security Chief
2. Click "Dive"
3. Observe prompt changes every ~15 seconds (10 story minutes)
4. Check console for prompt update logs
5. Verify alibi window at 60s (11:40 PM)
6. Confirm loop collapse at 90s (midnight)
```

---

## Key Achievements

✅ **Dynamic Time-Slotted Prompt System** - Prompts change based on story time  
✅ **Security Chief Complete** - Full 6-slot implementation with gateway details  
✅ **Updated Character Roster** - Secretary (saboteur) + Chief Scientist (witness)  
✅ **Scene Builder Engine** - Automatic prompt composition from markdown files  
✅ **Comprehensive Documentation** - README, USAGE, API reference  
✅ **Mystery Flow Guide** - Complete game mechanics documentation  

---

## Summary

You now have:
1. A **dynamic prompt system** that changes scenes based on time progression
2. **Complete Security Chief implementation** (6 time slots + gateway location)
3. **Updated mystery** with Secretary as saboteur and Chief Scientist as new witness
4. **Scene builder engine** for automatic prompt composition
5. **Full documentation** for extending to other characters

The system is ready for:
- Integration into MysteryStage component
- Testing with Security Chief
- Extension to remaining 5 characters
- Dynamic scene transitions during gameplay

**Total Files Created**: 11  
**Total Lines Written**: ~2,500+  
**Characters Complete**: 1/6 (Security Chief)  
**Characters Remaining**: 5 (Engineer, Janitor, VIP, Secretary, Scientist)
