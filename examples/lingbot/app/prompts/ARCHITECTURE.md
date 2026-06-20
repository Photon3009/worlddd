# Prompt System Architecture

## System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         MYSTERY GAME LOOP                       │
│                      (11:00 PM → 12:00 AM)                      │
└─────────────────────────────────────────────────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │   User Selects Host         │
                    │   (e.g., Security Chief)    │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   MysteryStage Component    │
                    │   - Tracks elapsed time     │
                    │   - Monitors discovered     │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Scene Builder Engine      │
                    │   (scene_builder.ts)        │
                    └──────────────┬──────────────┘
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        │                          │                          │
        ▼                          ▼                          ▼
┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│ Time Slot    │          │ Location     │          │ Clue         │
│ Calculator   │          │ Details      │          │ Context      │
│              │          │              │          │              │
│ elapsed: 45s │          │ (optional)   │          │ discovered   │
│ → 11:30-11:40│          │              │          │ Set          │
└──────┬───────┘          └──────┬───────┘          └──────┬───────┘
       │                         │                         │
       │                         │                         │
       └────────────────┬────────┴───────┬────────────────┘
                        │                │
                        ▼                ▼
                  ┌────────────────────────────┐
                  │   Load Markdown Files      │
                  │                            │
                  │   security_chief/          │
                  │   └─ timeslots/            │
                  │      └─ 11_30-11_40.md     │
                  └────────────┬───────────────┘
                               │
                               ▼
                  ┌────────────────────────────┐
                  │   Compose Final Prompt     │
                  │                            │
                  │ "This is a third-person... │
                  │  ...patrolling with        │
                  │  heightened awareness...   │
                  │  [KNOWN: sabotage_log]"    │
                  └────────────┬───────────────┘
                               │
                               ▼
                  ┌────────────────────────────┐
                  │   Send to LingBot          │
                  │   setPrompt({ prompt })    │
                  └────────────────────────────┘
```

## Time Slot Progression

```
Loop Timeline: 90 real seconds = 60 story minutes

Real Time    Story Time    Slot            Action
─────────────────────────────────────────────────────────────
0s           11:00 PM      11_00-11_10     Initial scene loads
↓                                           - Security Chief in cell
15s          11:10 PM      11_10-11_20     Prompt updates
↓                                           - Still locked, <10min
30s          11:20 PM      11_20-11_30     Prompt updates
↓                                           - Released, gateway check
45s          11:30 PM      11_30-11_40     Prompt updates
↓                                           - Patrol, hull breach alert
60s ←────    11:40 PM ←─── 11_40-11_50 ←── CRITICAL ALIBI WINDOW
↓                                           - At docking ring
75s          11:50 PM      11_50-12_00     Prompt updates
↓                                           - Racing back, discoveries
90s          12:00 AM      [END]           Loop collapses
```

## Data Flow

```
                    ┌─────────────────┐
                    │  User Input     │
                    │  - Host selected│
                    │  - Time elapsed │
                    └────────┬────────┘
                             │
                             ▼
        ┌────────────────────────────────────────┐
        │         Scene Context Object           │
        │  {                                     │
        │    hostId: 'security_chief',           │
        │    timeSlot: '11_40-11_50',           │
        │    location: 'docking_ring',          │
        │    discovered: Set(['sabotage_log']), │
        │    elapsed: 60,                       │
        │    storyMinutes: 40                   │
        │  }                                     │
        └────────┬───────────────────────────────┘
                 │
                 ▼
    ┌────────────────────────────┐
    │  buildScenePrompt()        │
    │                            │
    │  1. Load time slot MD      │
    │  2. Extract scene prompt   │
    │  3. Add location details   │
    │  4. Append clue context    │
    └────────┬───────────────────┘
             │
             ▼
    ┌──────────────────────────────────────┐
    │       Composed Prompt String         │
    │                                      │
    │ "This is a third-person-view video  │
    │  of Security Chief Mara Kade...     │
    │  working at docking ring hull       │
    │  breach... [2500 chars]"            │
    └────────┬─────────────────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │  LingBot API            │
    │  setPrompt({ prompt })  │
    │                         │
    │  → Video generation     │
    │  → Scene renders        │
    └─────────────────────────┘
```

## File Structure & Dependencies

```
app/
├── lib/
│   └── mystery.ts ──────────────┐
│                                 │
├── components/mystery/           │
│   └── MysteryStage.tsx ─────┐  │
│                              │  │
└── prompts/                   │  │
    ├── scene_builder.ts ◄─────┼──┘
    │   (imports mystery.ts)   │
    │                          │
    ├── security_chief/        │
    │   ├── timeslots/         │
    │   │   ├── 11_00-11_10.md ◄┼─ Loaded by
    │   │   ├── 11_10-11_20.md ◄┼─ scene_builder
    │   │   ├── 11_20-11_30.md ◄┼─ at runtime
    │   │   ├── 11_30-11_40.md ◄┼─ based on
    │   │   ├── 11_40-11_50.md ◄┼─ elapsed
    │   │   └── 11_50-12_00.md ◄┼─ time
    │   │                        │
    │   └── gateway/             │
    │       └── base.md ◄────────┘
    │
    ├── lead_engineer/ (TODO)
    ├── janitor/ (TODO)
    ├── vip_guest/ (TODO)
    ├── secretary/ (TODO)
    └── chief_scientist/ (TODO)
```

## Component Integration

```typescript
// MysteryStage.tsx (Enhanced)

import { buildScenePrompt, getTimeSlotForElapsed } from '../prompts/scene_builder';

function MysteryStage({ host, elapsed, discovered }) {
  const [currentPrompt, setCurrentPrompt] = useState<string | null>(null);

  // Initial prompt on scene start
  useEffect(() => {
    if (status !== 'ready') return;

    const loadInitialPrompt = async () => {
      const prompt = await buildScenePrompt({
        hostId: host.id,
        timeSlot: '11_00-11_10',
        discovered: new Set()
      });

      setCurrentPrompt(prompt);
      await setPrompt({ prompt });
      await start();
    };

    loadInitialPrompt();
  }, [status, host.id]);

  // Update prompt as time progresses
  useEffect(() => {
    if (status !== 'ready' || !live) return;

    const updatePrompt = async () => {
      const timeSlot = getTimeSlotForElapsed(elapsed, LOOP_SECONDS);

      const newPrompt = await buildScenePrompt({
        hostId: host.id,
        timeSlot,
        discovered,
        elapsed,
        storyMinutes: (elapsed / LOOP_SECONDS) * 60
      });

      if (newPrompt !== currentPrompt) {
        setCurrentPrompt(newPrompt);
        await setPrompt({ prompt: newPrompt });
      }
    };

    updatePrompt();
  }, [elapsed, status, live, host.id, discovered]);

  return <LingbotMainVideoView />;
}
```

## Clue Discovery Integration

```
┌────────────────────────────────────────────────────────┐
│              CLUE DISCOVERY SYSTEM                     │
└────────────────────────────────────────────────────────┘

Time: 11:40 PM (elapsed 60s)
Host: Security Chief

         ┌──────────────────────┐
         │ Check Perceivable    │
         │ Clues at This Time   │
         └──────────┬───────────┘
                    │
         ┌──────────▼───────────────────────┐
         │ ZENITH_CASE.clues.filter:        │
         │                                  │
         │ 1. storyTime <= 11:40            │
         │ 2. perceivableBy includes        │
         │    'security_chief'              │
         │ 3. Not already discovered        │
         └──────────┬───────────────────────┘
                    │
         ┌──────────▼───────────┐
         │ Found Clue:          │
         │ - alibi_security     │
         │ - alibi_vip          │
         │ - sabotage_log (via │
         │   console access)    │
         └──────────┬───────────┘
                    │
         ┌──────────▼───────────┐
         │ Add to discovered    │
         │ Set (persists across │
         │ loops)               │
         └──────────┬───────────┘
                    │
         ┌──────────▼───────────┐
         │ Rebuild prompt with  │
         │ clue context:        │
         │ [KNOWN: alibi_vip]   │
         └──────────────────────┘
```

## State Management

```
┌─────────────────────────────────────────────────────────┐
│                   GAME STATE                            │
└─────────────────────────────────────────────────────────┘

Lobby Phase:
  - selectedHostId: string | null
  - loop: number (1, 2, 3...)
  - discovered: Set<string> (PERSISTENT across loops)

        ▼ User clicks "Dive"

Loop Phase:
  - elapsed: number (0 → 90 seconds)
  - storyMinutes: number (0 → 60)
  - currentTimeSlot: TimeSlot (computed from elapsed)
  - currentPrompt: string (dynamically built)
  - toast: string | null (clue discovery notifications)

        ▼ Midnight (90s)

Collapse Phase:
  - Debrief shows discovered clues
  - Alibi board updates
  - User can accuse or dive again

        ▼ "Next Loop"

Back to Lobby:
  - loop increments
  - discovered PERSISTS (knowledge carries over)
  - selectedHostId resets to null
```

## Performance Optimization Strategy

```
┌──────────────────────────────────────────────────────┐
│         PROMPT LOADING STRATEGIES                    │
└──────────────────────────────────────────────────────┘

Strategy 1: On-Demand Loading (Current)
─────────────────────────────────────────
- Load prompt markdown when time slot reached
- Minimal initial load
- Small delay on prompt transitions

    Host Selected → Dive → Load 11_00 → Load 11_10 → ...

Strategy 2: Preload on Host Selection (Recommended)
────────────────────────────────────────────────────
- Load all 6 time slots when host selected
- Store in Map<TimeSlot, string>
- Instant prompt switching during loop

    Host Selected → Preload ALL 6 → Dive → Instant access

Strategy 3: Lazy Preload (Hybrid)
──────────────────────────────────
- Load initial slot immediately
- Preload remaining 5 in background
- Best of both worlds

    Host Selected → Load 11_00 → Start diving
                    └─> Background load 11_10...11_50

Implementation:

  // On host selection in Lobby
  const onHostSelected = async (hostId: string) => {
    setSelectedHostId(hostId);

    // Strategy 2: Preload all prompts
    const promptMap = await preloadHostPrompts(hostId);
    setPreloadedPrompts(promptMap);
  };

  // During loop
  const timeSlot = getTimeSlotForElapsed(elapsed, LOOP_SECONDS);
  const prompt = preloadedPrompts.get(timeSlot);
  // Instant access, no file I/O during loop
```

## Error Handling Flow

```
buildScenePrompt()
  │
  ├─ Try: Load {hostId}/timeslots/{slot}.md
  │   ├─ Success → Extract "## Scene Prompt" section
  │   └─ Fail → getFallbackPrompt(hostId)
  │       └─ Return host.prompt from mystery.ts
  │
  ├─ Try: Load {hostId}/locations/{location}.md (if location specified)
  │   ├─ Success → Append location details
  │   └─ Fail → Skip (optional layer)
  │
  ├─ Build clue context from discovered Set
  │   └─ Filter clues by hostId & time → Append [KNOWN: ...]
  │
  └─ Return composed prompt string
```

## Testing Flow

```
┌────────────────────────────────────────────┐
│           TESTING CHECKLIST                │
└────────────────────────────────────────────┘

1. File Loading
   ✓ Markdown files exist at correct paths
   ✓ "## Scene Prompt" section present
   ✓ Fallback to host.prompt if file missing

2. Time Slot Calculation
   ✓ elapsed 0s → 11_00-11_10
   ✓ elapsed 15s → 11_10-11_20
   ✓ elapsed 30s → 11_20-11_30
   ✓ elapsed 45s → 11_30-11_40
   ✓ elapsed 60s → 11_40-11_50 (CRITICAL)
   ✓ elapsed 75s → 11_50-12_00

3. Prompt Composition
   ✓ Base prompt loads correctly
   ✓ Location details append (if specified)
   ✓ Clue context adds [KNOWN: ...] tags
   ✓ Final prompt is well-formed

4. Dynamic Updates
   ✓ Prompt changes at 15s, 30s, 45s, 60s, 75s
   ✓ setPrompt() called with new content
   ✓ No duplicate updates (same prompt skipped)

5. Clue Integration
   ✓ Discovered clues persist in Set
   ✓ Clue context appears in prompts
   ✓ Only perceivable clues shown

6. Performance
   ✓ Prompt loads in <100ms
   ✓ No lag during time slot transitions
   ✓ Preloaded prompts access instantly
```

## Directory Naming Conventions

```
Character IDs (snake_case):
  security_chief
  lead_engineer
  janitor
  vip_guest
  secretary
  chief_scientist

Time Slots (HH_MM-HH_MM):
  11_00-11_10
  11_10-11_20
  11_20-11_30
  11_30-11_40
  11_40-11_50
  11_50-12_00

Locations (snake_case):
  gateway
  common_area
  reactor_hall
  medbay
  corridors
  docking_ring
  coolant_sublevel
  air_vents
  conference_pod
  escape_pods
  laboratory
  admin_office

File Extensions:
  .md  - Markdown prompt content
  .ts  - TypeScript code (scene_builder)
```

## Summary

This architecture provides:

✅ **Dynamic Prompts** - Change based on story time  
✅ **Modular Design** - Each character/slot is independent  
✅ **Clue Integration** - Discovered knowledge affects prompts  
✅ **Performance** - Preloading strategy minimizes lag  
✅ **Fallback Safety** - Graceful degradation if files missing  
✅ **Extensible** - Easy to add new characters/locations  

The system is production-ready for the Security Chief and can be extended to all 6 characters following the same pattern.
