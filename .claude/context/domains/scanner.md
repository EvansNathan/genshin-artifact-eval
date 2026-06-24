# Scanner — Upgrade/Fodder Screening

**Last Updated:** 2026-06-23
**Origin:** discovered

## Fast Entry Points
- `src/lib/scanner.ts` — `scanForUpgrades(inventory, equipped, profile)`, `equippedFromLocation(artifacts, location)`
- `src/lib/scanner.ts` — `STRICTNESS_THRESHOLDS` (strict/medium/lenient), `verdictFor()` — scan strictness levels
- `src/lib/potential.ts` — `realisticPotential()`, `AVG_ROLL_QUALITY` — realistic vs dream-roll potential (scanner.ts imports this; no longer defined locally)
- `src/lib/scanner.ts` — `locationsInScan()` — distinct equipped characters in a scan
- `src/lib/sets.ts` — `requiredSets()`, `inferOffPieceSlot()`, `setEligibility()` — set filtering / off-piece handling
- `src/components/UpgradeScanner.tsx` — per-slot upgrade list UI, equipped-character picker + visual loadout strip (replaces InventoryPanel in App.tsx)
- `src/data/characters.ts` — `GOOD_LOCATION_BY_ID` (characterId → GOOD location key)

## Architecture Decisions
- **Scanner is a fodder-screener, NOT a damage optimizer.** Compares a scanned (usually unleveled) candidate's `maxPotential` against the equipped piece's `currentScore`, same slot only. No stat totals, no team comp, no damage formula. Where: scanner.ts -> scanForUpgrades.
- **Verdict thresholds:** `marginPct >= 5` → 'likely', `>= -5` → 'maybe', else 'fodder'. `marginPct = (candidate.maxPotential - equippedCurrent) / candidate.idealCeiling * 100`. Where: scanner.ts -> scanForUpgrades.

## Touchpoints
- **scoring.md** — reuses `evaluateArtifact` unchanged
- **data-model.md** — `GOOD_LOCATION_BY_ID`, roll tiers
- **ui-and-state.md** — UpgradeScanner wired in App.tsx; goodImporter now parses `location`
- **roll-mode.md** — shares `realisticPotential` (potential.ts) and the asymmetric projected-vs-equipped-current comparison

## Gotchas
1. **Wrong main stat hard-forces 'fodder'** — ranking on substats alone made a Geo goblet show as a 'likely upgrade' for a Pyro DPS. The scanner overrides verdict to 'fodder' when `result.mainStatRating === 'poor'`, regardless of margin. Keep this guard. Where: scanner.ts -> scanForUpgrades (.map verdict assignment).
2. **Compares candidate POTENTIAL vs equipped CURRENT (asymmetric by design)** — candidate uses `maxPotential` (fully leveled), equipped uses `currentScore` (as-is now). Answers "could this, leveled, beat what I have now?" Not symmetric. Where: scanner.ts -> scanForUpgrades (equippedCurrent vs result.maxPotential).
3. **equippedFromLocation breaks slot ties by highest level** — stale scans can have two pieces claiming the same slot/location; highest level wins. Where: scanner.ts -> equippedFromLocation.
4. **Scanner uses realisticPotential, NOT scorer.maxPotential, for the margin** — scorer.maxPotential assumes every remaining roll hits the single best substat at max tier, wildly optimistic for a +0, which made fresh pieces rank as upgrades over finished ones. realisticPotential distributes expected rolls across the artifact's substats at avg quality (AVG_ROLL_QUALITY=0.85). Where: potential.ts -> realisticPotential (imported by scanner.ts); scanner.ts -> scanForUpgrades.
5. **Off-piece slot is inferred from the equipped loadout, not configured** — inferOffPieceSlot finds the one equipped slot whose set differs from the build's required set(s). If ambiguous (incomplete/all-on-set) it returns null and off-set pieces are allowed as "floating" off-piece candidates (flagged). Where: sets.ts -> inferOffPieceSlot; scanner.ts -> scanForUpgrades.
6. **Off-set piece in a committed slot is forced to fodder** — when enforceSet is on, a candidate whose set isn't required AND whose slot isn't the off-piece is offSetBlocked → fodder, regardless of substats. Where: sets.ts -> setEligibility; scanner.ts -> scanForUpgrades.
