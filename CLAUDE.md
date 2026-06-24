# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Navigation-First Workflow

**Before searching (Glob/Grep), check `.claude/context/` files first:**

1. **Read `.claude/context/index.md`** — Table of contents pointing to domain files
2. **Check glossary** — `.claude/context/glossary.md` for term disambiguation
3. **Scan domain files** — `.claude/context/domains/*.md` for entry points and gotchas
4. **Only then search** — If context doesn't answer your question, use Glob/Grep

Context files provide 1-2 jump navigation vs 5-10 searches.

## Commands

```bash
npm run dev       # Start dev server with HMR
npm run build     # Type-check and build for production (tsc -b && vite build)
npm run lint      # Run ESLint
npm run preview   # Preview production build locally
```

No test runner is configured yet.

## Architecture

**React 19 + TypeScript + Vite** SPA. All styles in `src/index.css` (dark Genshin-themed). `src/App.css` is intentionally empty.

### Source layout

```
src/
  types/
    artifact.ts     # Artifact, ArtifactSlot, MainStat, Substat, SubstatEntry, Rarity
    build.ts        # BuildProfile, SubstatWeights, MainStatPreferences
    evaluation.ts   # EvaluationResult, SubstatScore, Grade, Recommendation
  data/
    substats.ts     # SUBSTAT_ROLL_TIERS (per rarity), MAX_ROLL_VALUES (derived),
                    # SUBSTAT_LABELS, IS_PERCENT, DISPLAY_DECIMALS
    mainStats.ts    # VALID_MAIN_STATS, MAIN_STAT_LABELS, SLOT_LABELS,
                    # MAX_LEVEL_BY_RARITY, MAX_UPGRADES_BY_RARITY
    characters.ts   # CHARACTER_PROFILES — ~10 predefined BuildProfiles
  lib/
    scorer.ts       # evaluateArtifact(artifact, profile) → EvaluationResult (pure, no React)
    validator.ts    # validateArtifact(artifact) → ArtifactValidation
  store/
    profiles.tsx    # ProfilesProvider + useProfiles() — Context + localStorage
  components/
    ArtifactForm.tsx
    EvalResult.tsx
  App.tsx           # Profile selector + wires form → scorer → result
  index.css         # All styles
```

### Key design decisions

**`BuildProfile` is the central abstraction.** Preset characters and user customs are the same type. Presets in `data/characters.ts`; customs in localStorage via `ProfilesProvider`.

**Scoring model** — three scores, all as % of `idealCeiling`:
- `currentScore`: weighted RV of substats as-is
- `maxPotential`: current + remaining rolls hitting the best actual substat at max tier
- `artifactCeiling`: absolute best this 4-stat combo can reach at max level (independent of current rolls)
- `idealCeiling`: best possible for this slot/profile with any substat combo — the common denominator for all grades
- Grade thresholds (% of idealCeiling): S≥70%, A≥50%, B≥35%, C≥20%, D<20%
- For unleveled artifacts: grade shown is `potentialGrade`; recommendation is Roll/Fodder
- For maxed (+20) artifacts: grade shown is `currentGrade`; recommendation is Keep/Fodder

**Roll Value (RV)** = `(substat_value / MAX_ROLL_VALUE[rarity][stat]) * 100`. Weighted by build's substat weight (0–1).

**`SUBSTAT_ROLL_TIERS`** is keyed `Record<Rarity, Record<Substat, readonly number[]>>`. 1★ has 2 tiers, 2★ has 3, 3–5★ have 4. `MAX_ROLL_VALUES` is derived from it automatically.

**`scorer.ts` has zero React dependencies** — keep it that way.

**Validation** (`validator.ts`) checks each substat value can be formed by summing N roll tier values using the game's display rounding. Uses a recursive backtracking search. Returns per-substat errors (hard block) and a roll-count warning (soft, non-blocking).

### Artifact type details

```typescript
interface Artifact {
  id: string;
  slot: ArtifactSlot;
  rarity: Rarity;          // 1–5
  level: number;           // 0–20 for 5★
  mainStat: MainStat;
  substats: SubstatEntry[];
  is3Line: boolean;        // true = started with 3 substats; 4th was preview (new Genshin system)
}
```

**3-liner vs 4-liner:** A 3-liner uses one upgrade slot at +4 to confirm the 4th substat, giving it one fewer strengthening upgrade (8 total rolls at +20 vs 9 for a 4-liner). `is3Line` is set explicitly in the form — it's no longer inferrable from substat count because the new Genshin preview system shows all 4 stats at +0.

### ArtifactForm roll-tier buttons

Each substat row shows tier buttons (+2.72%, +3.11%, +3.50%, +3.89% for 5★ CR) to build values roll-by-roll:
- First click on an empty substat = sets initial roll value, **does not increment level**
- Subsequent clicks on an already-valued substat = upgrade roll, **increments level by +4**
- Buttons disabled when `upgradesDone >= maxUpgrades` (where maxUpgrades accounts for `is3Line`)
- Label shows remaining upgrade budget ("3 left:" or "Maxed")

## Context Cartographer (MANDATORY)

**You MUST invoke the Cartographer agent after any interaction that produces non-obvious knowledge.** This is not optional — treat it like committing code. If you traced a bug, answered an architecture question, resolved confusion, or discovered how something works, fire the Cartographer before moving on.

- **Instructions:** `.claude/CARTOGRAPHER_AGENT.md` — read this file at session start for the invocation template and discovery format
- **Threshold:** "Would a future session waste 3+ searches rediscovering this?"
- **Method:** Spawn a fresh background agent with a minimal prompt containing only the distilled discoveries
- **Metadata:** Context files use `Origin: discovered|designed|seeded` — not Confidence levels
- **Scope:** Captures routing (where to find code) and gotchas (traps that waste debugging time). Does NOT describe what code does — reading code is the correct behavior

### Trigger checklist — invoke the Cartographer when ANY of these occur:
1. **Debugging session completed** — root cause found, call chain traced, or gotcha identified
2. **Architecture question answered** — required reading multiple files or tracing across systems
3. **Confusion resolved** — term disambiguated, assumption corrected, non-obvious behavior explained
4. **Code change made** — new entry points, removed integrations, architectural decisions
5. **Investigation took 3+ searches** — if it was hard to find, it's worth saving

**Do NOT wait for the user to remind you.** Invoke it proactively as soon as discoveries are complete.
