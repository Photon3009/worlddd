# Mystery Flow Guide: "The 11th Hour Protocol"

## Overview
A time-loop detective game where players ("Weavers") inhabit 5 crew members' digital ghosts to solve who sabotaged the Zenith Research Station reactor before the loop collapses.

## Game Architecture

### Three Phases

#### 1. **Lobby (The Construct)**
- **Location**: `app/mystery/page.tsx` → `Lobby` component
- **Purpose**: Case briefing + host selection
- **UI Components**:
  - Case card with premise, question, sabotage details
  - Host selection grid (5 crew members)
  - Dive button (enabled when host selected)
- **State**: `phase: "lobby"`, `hostId: null`, `discovered: Set<string>()`

#### 2. **Loop (The 60 Minutes)**
- **Location**: `app/mystery/page.tsx` → `Loop` component
- **Duration**: 90 real seconds = 60 in-story minutes (configurable via `LOOP_SECONDS`)
- **Core Mechanics**:
  - **Live world**: `<LingbotProvider>` + `<MysteryStage>` renders walkable station through host's eyes
  - **Time-locked clues**: Revealed when (real_elapsed / LOOP_SECONDS) × 60 ≥ clue.storyTime AND current host can perceive it
  - **Persistent discovery**: `discovered` Set accumulates across loops
- **UI Components**:
  - `MysteryStage`: Live video world with WASD/arrow controls
  - `LoopTimer`: Clock showing story time (11:00 PM → midnight)
  - `HostCard`: Current host's advantage/blind spot
  - `ClueNotebook`: Scrollable list of discovered clues

**Clock Logic** (`page.tsx` lines 87-112):
```typescript
setInterval(() => {
  const storyMin = (elapsed / LOOP_SECONDS) * caseData.loopMinutes;
  for (const clue of caseData.clues) {
    if (discovered.has(clue.id)) continue;
    if (storyTimeToMinutes(clue.storyTime) > storyMin) continue;
    if (!currentHost || !clue.perceivableBy.includes(currentHost)) continue;
    // Reveal clue + show toast
  }
  if (elapsed >= LOOP_SECONDS) setPhase("collapse");
}, 1000);
```

#### 3. **Collapse (The Debrief)**
- **Location**: `app/mystery/page.tsx` → `Collapse` component
- **Trigger**: Midnight (90s elapsed)
- **UI Components**:
  - `DeductionBoard`: Alibi grid showing which suspects are cleared
  - Full `ClueNotebook`: All discovered clues
  - Accusation UI (enabled when all 5 alibis known)
  - `Verdict`: Shows if accusation is correct
- **Progression**: "Next Loop" button → back to Lobby with `discovered` intact

---

## Data Model (`app/lib/mystery.ts`)

### MysteryCase Structure
```typescript
{
  hosts: MysteryHost[],      // 5 crew members (Security, Engineer, Janitor, VIP, Medic)
  clues: Clue[],             // 9 clues (1 sabotage + 5 alibis + 3 corroboration)
  solution: {
    saboteurId: "medic",
    passcode: "842719",
    explanation: "..."
  }
}
```

### MysteryHost
- **Asymmetry**: Each has unique `advantage` + `blindSpot`
  - Security: Master keys, cameras ↔ Locked in cell until 11:20
  - Engineer: Read encrypted logs ↔ Deaf (can't hear alarms)
  - Janitor: Invisible, vent access ↔ No digital access
  - VIP: Invited to meetings ↔ Doesn't know layout/passwords
  - Medic: Medical records ↔ Pulled away by alarms
- **Perception**: Each clue lists `perceivableBy: string[]` (host IDs)

### Clue Types
- `"sabotage"`: What happened (11:40 PM reactor console tampering)
- `"alibi"`: Where a suspect was at 11:40 (4 clear, 1 fake)
- `"means"`, `"motive"`, `"premeditation"`: Corroboration evidence

---

## The Puzzle Solution

### Logic Chain
1. Reactor sabotaged at **11:40 PM** using Theo Lin's retinal scan
2. **4 alibis clear 4 suspects**:
   - Security: Docking ring (seen by VIP, own logs)
   - Engineer: Coolant sub-level (seen by Janitor from vent)
   - Janitor: Air vents (own memory + Security's motion logs)
   - VIP: Recorded board meeting (own memory + Security's camera feed)
3. **Medic's alibi breaks**: Claimed "emergency" but medbay records show NO patient (seen by Medic's own records + Engineer's alarm logs)
4. **Means**: Medic cloned Theo's retina at 11:10 "checkup" (Medic/Engineer can see export log)
5. **Motive**: Reactor poisoning crew; corporation buried it (Medic/VIP can see sealed files)

**By elimination**: Only the Medic lacks a valid alibi for 11:40 → Medic is saboteur.

---

## File Map

### Core Pages
- **`app/mystery/page.tsx`** (502 lines): Main game orchestration
  - Phases: Lobby → Loop → Collapse
  - Token fetcher: `/api/reactor/token` (same as classic app)
  - State: phase, hostId, loop, elapsed, discovered, toast

### Components
- **`app/components/mystery/MysteryStage.tsx`** (264 lines): Live world
  - Wraps `<LingbotMainVideoView>` from `@reactor-models/lingbot`
  - Auto-starts host's scene: `uploadFile(host.imageUrl)` → `setImage` → `setPrompt(host.prompt)` → `start()`
  - WASD movement, arrow look (via `setMovement`, `setLookHorizontal`, `setLookVertical`)
- **`app/components/mystery/LoopTimer.tsx`**: Clock (11:00 PM → midnight)
- **`app/components/mystery/HostCard.tsx`**: Host badge (icon, name, advantage/blindSpot)
- **`app/components/mystery/ClueNotebook.tsx`**: Scrollable clue list
- **`app/components/mystery/DeductionBoard.tsx`**: Alibi grid

### Data
- **`app/lib/mystery.ts`** (475 lines): `ZENITH_CASE` + helpers
  - `findHost(caseData, id)`: Get host by ID
  - `alibiFor(caseData, hostId)`: Get alibi clue for suspect
  - `storyTimeToMinutes("11:40")` → 40
  - `minutesToStoryClock(40)` → "11:40 PM"

---

## How Clues Unlock

### Perception Matrix
| Clue                  | Perceivable By                     | Why                                                    |
|-----------------------|-------------------------------------|--------------------------------------------------------|
| Sabotage log          | Engineer                            | Only one who can read encrypted reactor logs           |
| Theo's alibi          | Janitor                             | Saw him from vent above sub-level                      |
| Security's alibi      | Security, VIP                       | Chief knows own movements; VIP was escorted nearby     |
| Janitor's alibi       | Janitor, Security                   | Janitor lived it; Security can pull vent motion logs   |
| VIP's alibi           | VIP, Security                       | VIP attended; Security can review meeting camera feed  |
| Medic's broken alibi  | Medic, Engineer                     | Medic's own records; Engineer reads alarm-system log   |
| Retina cloning        | Medic, Engineer                     | Medic's records; Engineer reads data-export log        |
| Reactor poisoning     | Medic, VIP                          | Medic wrote files; VIP holds corporate burial order    |
| Escape pod            | Medic                               | Only by inhabiting saboteur do you see the prepped pod |

### Example: Cracking the Case
**Loop 1 (Engineer)**:
- 11:40: See sabotage log (Theo's retina at console)
- 11:35: See Medic's fake alarm (no patient admitted)
- 11:10: See Medic cloned Theo's retina

**Loop 2 (Janitor)**:
- 11:40: See Theo in coolant sub-level (clears Theo)
- 11:40: See own alibi (in vents)

**Loop 3 (Security)**:
- 11:40: See own alibi (docking ring)
- 11:40: Confirm VIP's meeting (camera feed)
- 11:40: Confirm Janitor's vent location (motion logs)

**Loop 4 (VIP)**:
- 11:40: See own alibi (board meeting)
- 11:20: See reactor poisoning files (motive)

**Debrief**: 4 alibis clear 4 suspects → Only Medic lacks alibi → Accuse Medic → Correct!

---

## Technical Integration

### LingbotProvider Setup
```typescript
<LingbotProvider
  key={`mystery-${host.id}-${loop}`}  // Fresh session per host+loop
  getJwt={fetchToken}                  // JWT from /api/reactor/token
  connectOptions={{ autoConnect: true }}
>
  <MysteryStage host={host} toast={toast} />
</LingbotProvider>
```

### Auto-Start Flow (MysteryStage.tsx lines 94-112)
1. Wait for `status === "ready"`
2. Fetch `host.imageUrl` as blob
3. `uploadFile(blob)` → get ref
4. `setImage({ image: ref })` → wait for `useLingbotImageAccepted()`
5. `setPrompt({ prompt: host.prompt })`
6. `start()` → world boots

### Movement Controls
- **WASD**: `setMovement({ movement: "forward" | "back" | "strafe_left" | "strafe_right" | "idle" })`
- **Arrows**: `setLookHorizontal({ look_horizontal: "left" | "right" | "idle" })`, `setLookVertical({ look_vertical: "up" | "down" | "idle" })`

---

## Styling & Theming

### Accent System (`ACCENTS` in mystery.ts)
Each host has a color (`accent: AccentKey`) → maps to Tailwind classes:
```typescript
ACCENTS["rose"] = {
  text: "text-rose-300",
  border: "border-rose-500/60",
  bg: "bg-rose-500/10",
  dot: "bg-rose-400",
  ring: "ring-rose-500/40"
}
```
Used in HostCard borders, ClueNotebook highlights, etc.

### Cinematic UI
- Black background + zinc borders
- Vignette overlays on live video
- Soft pulses on status dots
- Flash animation on loop collapse (`@keyframes flash` in Collapse)

---

## Future Extensions (Stubbed)

### Step 4: Live World (In Progress)
- Currently: `MysteryStage` shows placeholder ref images
- Goal: Full walkable station (WASD controls are live)

### Step 5: NPC Interrogation
- Model: Long Live 2.0 for <100ms reactive NPCs
- UI: Dialogue trees during loop

### Step 6: Golden Loop
- After correct accusation: choreographed sequence to defuse reactor
- Uses Helios for dramatic voice/world shifts

---

## Running the Mystery

### Commands
```bash
make dev          # Start on port 3005
# Navigate to http://localhost:3005/mystery
```

### Dev Notes
- **Loop duration**: Change `LOOP_SECONDS` (line 55) → 90 = demoable, 3600 = real-time hour
- **Add clues**: Extend `ZENITH_CASE.clues` in `mystery.ts` + assign `perceivableBy`
- **New case**: Copy `ZENITH_CASE` structure, wire in `MysteryPage` props

---

## Key Takeaways

1. **Asymmetric information**: No single host sees everything → forces multiple loops
2. **Time as progression**: Each loop reveals clues at story time, not arbitrary triggers
3. **Fair puzzle**: 100% solvable by elimination (4 clear alibis → 1 guilty)
4. **Persistent knowledge**: `discovered` Set carries across loops (the "weaving")
5. **Additive feature**: Zero changes to classic Lingbot app — entire mystery lives in `/mystery` route

---

## Debugging Tips

### "Cannot read properties of undefined (reading 'pollSessionReady')"
- **Cause**: SDK version mismatch between `@reactor-models/lingbot` and `@reactor-team/js-sdk`
- **Fix**: Ensure `examples/lingbot/package.json` has `"@reactor-team/js-sdk": "^2.12.0"` (matches root)

### Clues not appearing
- Check `perceivableBy` array includes current `hostId`
- Verify `storyTimeToMinutes(clue.storyTime)` ≤ current story minute
- Confirm clue not already in `discovered` Set

### Loop doesn't collapse at midnight
- Ensure `elapsed >= LOOP_SECONDS` triggers `setPhase("collapse")`
- Check interval cleanup in `useEffect` deps

### Video not loading
- Verify `host.imageUrl` path exists (currently uses placeholder images)
- Check `/api/reactor/token` returns valid JWT
- Inspect `useLingbot()` `status`: "connecting" → "waiting" → "ready"
