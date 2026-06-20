# Mystery Game - First-Person Security Chief Implementation

## ✅ COMPLETED

### 1. Character Roster Updated (6 Characters)

**File**: `app/lib/mystery.ts`

- ✅ Security Chief (Mara Kade) 🛡️ - Gateway controller
- ✅ Lead Engineer (Theo Lin) 🔧 - Reactor systems  
- ✅ Janitor (Olund Pratt) 🧹 - Invisible observer
- ✅ VIP Guest (Dr. Cassian Voss) 🎩 - Corporate observer
- ✅ **Secretary (Iris Kane)** 📋 - **NEW - THE SABOTEUR** (replaced Medic)
- ✅ **Chief Scientist (Dr. Marcus Vale)** 🔬 - **NEW** - Research director

### 2. First-Person Entry Point

**Files Created**:
- `app/prompts/security_chief/first_person_prompt.ts` - First-person prompt
- `app/prompts/security_chief/gateway/first_person_entry.md` - Gateway scene
- `app/prompts/security_chief/timeslots/11_20-11_30_first_person.md` - First-person time slot

**Implementation**:
- Security Chief uses **first-person perspective** camera
- All other characters use **third-person perspective** (original)
- Gateway scene shows delegation entering (all 5 NPCs meet the player)

### 3. Lobby Modifications

**File**: `app/mystery/page.tsx`

**Changes**:
- ✅ `hostId` defaults to `"security_chief"` (forced starting character)
- ✅ Added `firstLoopComplete` state tracking
- ✅ Modified `Lobby` component:
  - First loop: Shows ONLY Security Chief card
  - Display message: "First playthrough must begin as Security Chief"
  - Button text: "START AS SECURITY CHIEF"
  - All 6 characters unlocked after first loop complete

### 4. MysteryStage Integration

**File**: `app/components/mystery/MysteryStage.tsx`

**Changes**:
- ✅ Imports first-person prompt
- ✅ Conditional prompt switching:
  - Security Chief → `SECURITY_CHIEF_FIRST_PERSON_ENTRY`
  - All others → `host.prompt` (third-person)

### 5. Gateway Scene Details

**Location**: Gateway checkpoint at 11:20-11:26 PM

**Sequence**:
1. **11:22 PM** - Lead Engineer Theo Lin enters (grease-stained jumpsuit)
2. **11:23 PM** - Janitor Olund Pratt enters (cleaning cart)
3. **11:24 PM** - Secretary Iris Kane enters (stressed, admin files)
4. **11:25 PM** - Chief Scientist Dr. Marcus Vale enters (lab coat, arrogant)
5. **11:26 PM** - VIP Dr. Cassian Voss enters (navy suit, witness)

**Player Actions**:
- See each crew member approach from first-person view
- Raise master keycard to scanner (hand visible in frame)
- Authorize access - blast doors open
- Watch crew enter common area
- All 5 logged and admitted

### 6. Camera Perspective Specifications

**First-Person (Security Chief)**:
```
Camera view locked at eye level (5'10" height)
WASD: Move body (forward/back/strafe)
Arrows: Turn head/gaze direction
Hands visible when operating console/keycard
Tactical uniform sleeves visible at bottom of frame
```

**Third-Person (All Others)**:
```
Strict centered rear view
Character locked at frame center
Camera tracks from behind and above
Arrow keys turn character heading (not camera orbit)
Preserves rear-view framing
```

### 7. Prompt System Structure

**Created Files**:
```
app/prompts/
├── security_chief/
│   ├── first_person_prompt.ts        ✅ Main first-person prompt
│   ├── gateway/
│   │   ├── base.md                   ✅ Third-person gateway
│   │   └── first_person_entry.md     ✅ First-person gateway
│   └── timeslots/
│       ├── 11_00-11_10.md           ✅ Cell imprisonment
│       ├── 11_10-11_20.md           ✅ Still locked
│       ├── 11_20-11_30.md           ✅ Released, gateway ops
│       ├── 11_20-11_30_first_person.md ✅ FP version
│       ├── 11_30-11_40.md           ✅ Patrol, hull breach
│       ├── 11_40-11_50.md           ✅ Docking ring (ALIBI)
│       └── 11_50-12_00.md           ✅ Final minutes
```

### 8. Updated Mystery Logic

**Saboteur**: Secretary Iris Kane (replaces Medic Dr. Aria Sun)

**Method**:
1. **11:10 PM** - Cloned Engineer's retinal scan from admin database
2. **11:35 PM** - Claimed "emergency admin work" (fake alibi)
3. **11:40 PM** - Used cloned retina at reactor console to disable safeties
4. **Pre-planned** - Escape pod 04 fueled and keyed to her biometric

**Alibis**:
- ✅ Security Chief - Docking ring (camera + VIP witness)
- ✅ Lead Engineer - Coolant sub-level (Janitor sees from vent)
- ✅ Janitor - Air vents (motion logs)
- ✅ VIP Guest - Board meeting (recording + witnesses)
- ✅ Chief Scientist - Laboratory (experiment logs)
- ❌ **Secretary - Claims "admin work" but logs show NO reports filed**

### 9. Bug Fixes

**Fixed**: Curly quotes syntax error in `mystery.ts`
- Replaced all `" "` with `" "`
- Replaced all `' '` with `' '`
- TypeScript compilation now succeeds

---

## 🎮 How to Play

### Starting the Game

```bash
make dev
# Navigate to http://localhost:3005/mystery
```

### First Playthrough

1. **Lobby shows**: Only Security Chief Mara Kade card
2. **Message**: "First playthrough must begin as Security Chief Mara Kade. You are the gateway controller with master access to the station."
3. **Click**: "START AS SECURITY CHIEF" button
4. **Experience**: First-person perspective gateway scene

### Gameplay (Security Chief)

**11:20-11:26 PM - Gateway Control**:
- You stand at security console (first-person view)
- Five crew members approach and request access
- You authorize each with master keycard
- Watch them enter common area through blast doors
- All movements logged for investigation

**Controls**:
- **W** - Step forward (approach console, move down corridor)
- **S** - Step backward
- **A/D** - Strafe left/right along console
- **←→** - Turn head left/right (look at crew, check monitors)
- **↑↓** - Look up/down (cameras, console screens)

**Interactive Elements**:
- Console displays: Access logs, camera feeds, motion sensors
- Master keycard: Swipe to authorize (hand enters frame)
- Blast doors: Watch open/close as crew enters
- Camera grid: 9-camera monitoring system

### After First Loop

- **Debrief**: Review discovered clues
- **Next Loop**: All 6 characters unlocked for selection
- **Other Characters**: Use third-person perspective

---

## 📊 Implementation Status

| Component | Status | Details |
|-----------|--------|---------|
| **6-Character Roster** | ✅ Complete | Secretary + Chief Scientist added |
| **Security Chief FP** | ✅ Complete | First-person prompt ready |
| **Gateway Scene** | ✅ Complete | Delegation entry sequence written |
| **Lobby Lock** | ✅ Complete | Forces Security Chief first playthrough |
| **MysteryStage** | ✅ Complete | Conditional prompt switching |
| **Bug Fixes** | ✅ Complete | Curly quotes resolved |
| **TypeScript** | ✅ Passing | No compilation errors |

---

## 🔄 Next Steps (Optional Enhancements)

### 1. Dynamic Prompt Switching (Not Implemented Yet)
Integrate `scene_builder.ts` to change prompts during loop based on time:
- 11:20-11:30 → Gateway scene
- 11:30-11:40 → Patrol scene
- 11:40-11:50 → Docking ring scene

### 2. NPC Interactions (Future)
Add Long Live 2.0 integration for interrogating suspects during loop

### 3. Additional Characters
Create time-slotted prompts for remaining 5 characters:
- Lead Engineer (0/6 prompts)
- Janitor (0/6 prompts)
- VIP Guest (0/6 prompts)
- Secretary (0/6 prompts)
- Chief Scientist (0/6 prompts)

### 4. Location-Specific Prompts
Expand gateway prompt to other locations:
- Common area
- Reactor hall
- Medbay
- Laboratory
- Admin office

---

## 📝 Technical Notes

### First-Person Prompt Format

```typescript
export const SECURITY_CHIEF_FIRST_PERSON_ENTRY = `
This is a first-person-view video from the perspective of Security Chief Mara Kade...

[Environment description showing what YOU see]

First-person camera behavior:
- Camera locked at head height
- WASD moves your body
- Arrow keys turn your head/gaze
- Hands visible when operating controls

[Scene description from YOUR perspective]

[Interactive elements and player agency]
`;
```

### Conditional Usage in MysteryStage

```typescript
const promptToUse = host.id === 'security_chief' 
  ? SECURITY_CHIEF_FIRST_PERSON_ENTRY 
  : host.prompt;

await setPrompt({ prompt: promptToUse });
```

---

## ✅ Verification Checklist

- [x] TypeScript compiles without errors
- [x] All 6 characters defined in mystery.ts
- [x] Security Chief forced on first loop
- [x] First-person prompt created
- [x] Gateway scene written
- [x] MysteryStage uses conditional prompts
- [x] Lobby shows unlock message
- [x] Solution updated to reference Secretary
- [x] Clues updated for new characters
- [x] Curly quotes syntax fixed

---

## 🎯 Summary

The mystery game now features:

1. **6-character investigation** (Security Chief, Engineer, Janitor, VIP, Secretary, Chief Scientist)
2. **First-person entry** as Security Chief Mara Kade
3. **Gateway control scene** where you meet all 5 delegation members
4. **Locked first playthrough** - must start as Security Chief
5. **Perspective switching** - first-person for Security Chief, third-person for others
6. **Complete mystery logic** - Secretary Iris Kane is the saboteur

All code is functional and ready to test with `make dev`.
