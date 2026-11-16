# Mystery Prompt System - Complete Index

## 📚 Documentation Files

| File | Purpose | Status |
|------|---------|--------|
| **INDEX.md** (this file) | Central navigation and quick reference | ✅ |
| **README.md** | System overview and structure | ✅ |
| **USAGE.md** | Complete usage guide with API reference | ✅ |
| **ARCHITECTURE.md** | Flow diagrams and technical architecture | ✅ |
| **character_roster_update.md** | Updated 6-person crew details | ✅ |
| **scene_builder.ts** | Dynamic prompt composition engine | ✅ |

## 🎭 Character Implementation Status

| Character | ID | Saboteur? | Time Slots | Gateway Prompt | Total |
|-----------|----|-----------|-----------:|---------------:|------:|
| Security Chief | `security_chief` | ✅ Cleared | **6/6** ✅ | ✅ | **7/7** |
| Lead Engineer | `lead_engineer` | ✅ Cleared | 0/6 ⏳ | ⏳ | 0/7 |
| Janitor | `janitor` | ✅ Cleared | 0/6 ⏳ | ⏳ | 0/7 |
| VIP Guest | `vip_guest` | ✅ Cleared | 0/6 ⏳ | ⏳ | 0/7 |
| Secretary | `secretary` | ❌ **SABOTEUR** | 0/6 ⏳ | ⏳ | 0/7 |
| Chief Scientist | `chief_scientist` | ✅ Cleared | 0/6 ⏳ | ⏳ | 0/7 |
| **TOTAL** | 6 characters | 1 saboteur | **6/36** | **1/6** | **7/42** |

**Progress**: 16.7% complete (7/42 prompts)

## 📂 Directory Tree

```
app/prompts/
│
├── 📄 INDEX.md                      ← You are here
├── 📄 README.md                     ← Start here
├── 📄 USAGE.md                      ← API reference
├── 📄 ARCHITECTURE.md               ← Flow diagrams
├── 📄 character_roster_update.md   ← Character details
├── 💾 scene_builder.ts              ← Core engine (258 lines)
│
├── security_chief/                  ✅ COMPLETE
│   ├── timeslots/
│   │   ├── 11_00-11_10.md          ✅ Locked in cell
│   │   ├── 11_10-11_20.md          ✅ Still locked, <10min
│   │   ├── 11_20-11_30.md          ✅ Released, gateway
│   │   ├── 11_30-11_40.md          ✅ Patrol, hull breach alert
│   │   ├── 11_40-11_50.md          ✅ Docking ring (ALIBI)
│   │   └── 11_50-12_00.md          ✅ Final minutes
│   └── gateway/
│       └── base.md                  ✅ Gateway checkpoint
│
├── lead_engineer/                   ⏳ TODO
│   ├── timeslots/
│   │   ├── 11_00-11_10.md          ⏳ Reactor diagnostics
│   │   ├── 11_10-11_20.md          ⏳ Medbay checkup (retina cloned)
│   │   ├── 11_20-11_30.md          ⏳ System log review
│   │   ├── 11_30-11_40.md          ⏳ Heading to sub-level
│   │   ├── 11_40-11_50.md          ⏳ Coolant sub-level (ALIBI)
│   │   └── 11_50-12_00.md          ⏳ Emergency shutdown
│   └── locations/
│       └── reactor_hall.md          ⏳
│
├── janitor/                         ⏳ TODO
│   ├── timeslots/
│   │   ├── 11_00-11_10.md          ⏳ Service rounds
│   │   ├── 11_10-11_20.md          ⏳ Common area cleaning
│   │   ├── 11_20-11_30.md          ⏳ Vent access prep
│   │   ├── 11_30-11_40.md          ⏳ Entering vents
│   │   ├── 11_40-11_50.md          ⏳ Air vents (ALIBI - sees Engineer)
│   │   └── 11_50-12_00.md          ⏳ Escaping through vents
│   └── locations/
│       └── air_vents.md             ⏳
│
├── vip_guest/                       ⏳ TODO
│   ├── timeslots/
│   │   ├── 11_00-11_10.md          ⏳ Station tour
│   │   ├── 11_10-11_20.md          ⏳ Reviewing files
│   │   ├── 11_20-11_30.md          ⏳ Board meeting prep
│   │   ├── 11_30-11_40.md          ⏳ Entering conference pod
│   │   ├── 11_40-11_50.md          ⏳ Board meeting (ALIBI)
│   │   └── 11_50-12_00.md          ⏳ Meeting interrupted
│   └── locations/
│       └── conference_pod.md        ⏳
│
├── secretary/                       ⏳ TODO (SABOTEUR)
│   ├── timeslots/
│   │   ├── 11_00-11_10.md          ⏳ Admin office, files
│   │   ├── 11_10-11_20.md          ⏳ Accessing retinal database
│   │   ├── 11_20-11_30.md          ⏳ Reviewing radiation files
│   │   ├── 11_30-11_40.md          ⏳ Prepping escape pod
│   │   ├── 11_40-11_50.md          ⏳ At reactor console (SABOTAGE)
│   │   └── 11_50-12_00.md          ⏳ Destroying evidence
│   └── locations/
│       ├── admin_office.md          ⏳
│       └── reactor_console.md       ⏳
│
└── chief_scientist/                 ⏳ TODO
    ├── timeslots/
    │   ├── 11_00-11_10.md          ⏳ Lab, crew vitals
    │   ├── 11_10-11_20.md          ⏳ Research data review
    │   ├── 11_20-11_30.md          ⏳ Radiation analysis
    │   ├── 11_30-11_40.md          ⏳ Antimatter tests
    │   ├── 11_40-11_50.md          ⏳ Laboratory (ALIBI)
    │   └── 11_50-12_00.md          ⏳ Emergency protocols
    └── locations/
        └── laboratory.md            ⏳
```

## 🕐 Time Slot Quick Reference

| Slot | Real Time | Story Time | Key Events |
|------|-----------|------------|------------|
| **11_00-11_10** | 0-15s | 11:00-11:10 PM | **Setup phase** |
| Security Chief | - | Locked in cell | Blind spot active |
| Engineer | - | Reactor diagnostics | Normal operations |
| Janitor | - | Service rounds | Invisible observer |
| VIP | - | Station tour | Outsider orientation |
| Secretary | - | Admin files | Gathering intel |
| Scientist | - | Lab work | Research baseline |

| **11_10-11_20** | 15-30s | 11:10-11:20 PM | **Retina cloning window** |
| Security Chief | - | Still locked (<10min) | Frustration peaks |
| **Engineer** | - | **Medbay "checkup"** | **Retina cloned here** |
| Janitor | - | Common area cleaning | Eavesdropping |
| VIP | - | Reviewing sealed files | Discovery phase |
| **Secretary** | - | **Database access** | **Clones retina** |
| Scientist | - | Data review | Research continues |

| **11_20-11_30** | 30-45s | 11:20-11:30 PM | **Investigation phase** |
| **Security Chief** | - | **Released!** Gateway | Surveillance restored |
| Engineer | - | System log review | Encryption work |
| Janitor | - | Vent access prep | Invisible movement |
| VIP | - | Board meeting prep | High-level briefing |
| Secretary | - | Radiation file review | Motive solidifies |
| Scientist | - | Radiation analysis | Data correlation |

| **11_30-11_40** | 45-60s | 11:30-11:40 PM | **Pre-sabotage tension** |
| Security Chief | 11:38 | Hull breach alert | Diverted away |
| Engineer | - | Heading to sub-level | Leak response |
| Janitor | - | Entering vent system | Positioning |
| VIP | - | Entering conference | Meeting starts |
| **Secretary** | 11:35 | **Prepping escape pod** | **Final prep** |
| Scientist | - | Antimatter stability tests | Lab locked in |

| **11_40-11_50** | 60-75s | **11:40-11:50 PM** | **CRITICAL ALIBI WINDOW** |
| Security Chief | **11:40** | **Docking ring** | ✅ ALIBI (camera + VIP) |
| Engineer | **11:40** | **Coolant sub-level** | ✅ ALIBI (Janitor sees) |
| Janitor | **11:40** | **Air vents** | ✅ ALIBI (motion logs) |
| VIP | **11:40** | **Board meeting** | ✅ ALIBI (recording) |
| **Secretary** | **11:40** | **REACTOR CONSOLE** | ❌ **SABOTAGE** |
| Scientist | **11:40** | **Laboratory** | ✅ ALIBI (experiment logs) |

| **11_50-12_00** | 75-90s | 11:50-12:00 AM | **Final minutes / collapse** |
| Security Chief | - | Racing back | Discovers clues |
| Engineer | - | Emergency shutdown | Failure cascade |
| Janitor | - | Escaping vents | Alarm response |
| VIP | - | Meeting interrupted | Confusion |
| Secretary | - | Destroying evidence | Cover-up |
| Scientist | - | Emergency protocols | Data preservation |

## 🎯 Critical Moments Timeline

```
11:00 PM ───┬─ Security Chief locked in cell (blind spot begins)
            │
11:10 PM ───┼─ Secretary accesses Engineer's retinal scan from database
            │  (Means: retina cloning begins)
            │
11:20 PM ───┼─ Security Chief released from cell (blind spot ends)
            │
11:30 PM ───┼─ Scientist analyzing radiation poisoning data
            │  (Motive: corporate coverup discovered)
            │
11:35 PM ───┼─ Secretary preps escape pod (passcode 842719)
            │  (Premeditation: solo escape planned)
            │
11:38 PM ───┼─ Security Chief receives hull breach alert
            │  (Diversion: pulls Security away from reactor)
            │
11:40 PM ═══╪═ SABOTAGE MOMENT
     ↓      │  - Secretary at reactor console
     ↓      │  - Uses cloned retinal scan
     ↓      │  - Disables all safeties
     ↓      │  - Everyone else has alibi
            │
11:45 PM ───┼─ Secretary returns to admin office
            │  (Cover-up: destroys access logs)
            │
11:50 PM ───┼─ Station-wide alarms
            │  (Detection: sabotage discovered)
            │
12:00 AM ═══╧═ REACTOR BREACH
               Loop collapses
```

## 🔍 Clue Perception Matrix

| Clue | Who Can See It | Why |
|------|----------------|-----|
| **Sabotage Log** | Engineer, Scientist | Encrypted reactor logs |
| **Engineer's Alibi** | Janitor | Visual from air vent |
| **Security's Alibi** | Security, VIP | Own memory + witness |
| **Janitor's Alibi** | Janitor, Security | Own memory + motion logs |
| **VIP's Alibi** | VIP, Security | Meeting attendance + camera |
| **Scientist's Alibi** | Scientist, Engineer | Experiment logs + timestamps |
| **Secretary's Fake Alibi** | Secretary, Engineer | Admin logs show NO reports filed |
| **Retina Cloning** | Secretary, Scientist | Database access logs |
| **Radiation Poisoning** | Secretary, Scientist, VIP | Files + research data + coverup order |
| **Escape Pod Prep** | Secretary | Only saboteur finds it |

## 🚀 Quick Start Guide

### 1. Read the Documentation
```bash
# Start here
cat app/prompts/README.md

# API reference
cat app/prompts/USAGE.md

# Architecture
cat app/prompts/ARCHITECTURE.md
```

### 2. Test Security Chief (Complete)
```bash
make dev
# Navigate to http://localhost:3005/mystery
# Select Security Chief → Dive
# Watch prompts change every ~15s
```

### 3. Create Prompts for Another Character
```bash
# Copy Security Chief structure
cp -r app/prompts/security_chief app/prompts/lead_engineer

# Edit each time slot file
# - Update character description
# - Update location/activity
# - Update perceivable clues
```

### 4. Integrate into MysteryStage
```typescript
import { buildScenePrompt } from '../prompts/scene_builder';

// Replace static prompt with dynamic
const prompt = await buildScenePrompt({
  hostId: host.id,
  timeSlot: getTimeSlotForElapsed(elapsed, LOOP_SECONDS),
  discovered
});

await setPrompt({ prompt });
```

## 📊 Development Roadmap

### Phase 1: Security Chief ✅ COMPLETE
- [x] 6 time-slotted prompts
- [x] Gateway location prompt
- [x] Scene builder integration (code ready)
- [x] Documentation complete

### Phase 2: Remaining Characters ⏳ IN PROGRESS
- [ ] Lead Engineer (6 time slots + reactor hall)
- [ ] Janitor (6 time slots + air vents)
- [ ] VIP Guest (6 time slots + conference pod)
- [ ] Secretary - SABOTEUR (6 time slots + admin office)
- [ ] Chief Scientist (6 time slots + laboratory)

### Phase 3: Integration ⏳ PENDING
- [ ] Update mystery.ts with new character roster
- [ ] Replace Medic → Secretary in ZENITH_CASE
- [ ] Add Chief Scientist to ZENITH_CASE.hosts
- [ ] Update clue perceivableBy arrays
- [ ] Integrate scene_builder into MysteryStage component

### Phase 4: Testing ⏳ PENDING
- [ ] Test all 6 characters with dynamic prompts
- [ ] Verify time slot transitions
- [ ] Confirm clue discovery triggers
- [ ] Validate alibi confirmations
- [ ] End-to-end mystery solve test

### Phase 5: Polish ⏳ FUTURE
- [ ] Location-specific prompts for all areas
- [ ] NPC interaction hints
- [ ] Environmental sound cues
- [ ] Perception advantage notes
- [ ] Performance optimization (preloading)

## 🎓 Learning Resources

### For Understanding the Mystery
1. **mystery-flow.md** - Game mechanics overview
2. **character_roster_update.md** - Who's who and their alibis
3. **11_40-11_50.md** files - Critical alibi window details

### For Building Prompts
1. **USAGE.md** - API reference and examples
2. **security_chief/timeslots/** - Template examples
3. **scene_builder.ts** - Source code with comments

### For System Architecture
1. **ARCHITECTURE.md** - Flow diagrams
2. **README.md** - Directory structure
3. **INDEX.md** (this file) - Navigation

## 💡 Key Concepts

### Time-Slotted Prompts
Prompts that change based on in-game time progression, creating dynamic narrative flow.

### Perceivable Clues
Information that only certain characters can discover based on their advantages/positions.

### Alibi Window (11:40-11:50 PM)
The 10-minute period when the sabotage occurs. Each character's location during this window is critical.

### Scene Builder
TypeScript engine that composes prompts from markdown files + context data.

### Persistent Discovery
Clues discovered in one loop carry over to subsequent loops (the "weaving" mechanic).

## 📞 Getting Help

- **Bug reports**: Check console logs, verify file paths
- **Prompt not loading**: Fallback will use `host.prompt` from mystery.ts
- **Time slots wrong**: Verify `getTimeSlotForElapsed()` calculation
- **Clues not appearing**: Check `perceivableBy` array and `storyTime`

## 🏁 Current Status

**System**: ✅ Production-ready (scene_builder.ts complete)  
**Documentation**: ✅ Comprehensive (5 markdown files)  
**Characters**: 1/6 complete (Security Chief done)  
**Integration**: ⏳ Pending (code ready, needs wiring)  
**Testing**: ⏳ Pending (Security Chief can be tested)  

**Next Steps**: Create time-slotted prompts for remaining 5 characters

---

**Last Updated**: 2026-06-20  
**Version**: 1.0  
**Status**: Security Chief complete, system ready for extension
