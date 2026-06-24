# Scoring & Validation

**Last Updated:** 2026-06-23
**Origin:** seeded

The pure evaluation engine. Zero React dependencies — keep it that way.

## Fast Entry Points
- `src/lib/scorer.ts` — `evaluateArtifact(artifact, profile)` → `EvaluationResult` (the public entry; everything else here is private)
- `src/lib/scorer.ts` — `getRemainingRolls(artifact)` (exported; also used by UI)
- `src/lib/scorer.ts` — `calcCurrentScore` / `calcMaxPotential` / `calcArtifactCeiling` / `calcIdealCeiling` (the four scores)
- `src/lib/scorer.ts` — `assignGrade` / `gradeFromPercent` / `assignRecommendation` (grade + Keep/Roll/Fodder)
- `src/lib/validator.ts` — `validateArtifact(artifact)` → `ArtifactValidation`
- `src/lib/validator.ts` — `findRollCount(...)` (recursive backtracking: can a displayed value be summed from N roll tiers?)
- `src/types/evaluation.ts` — `EvaluationResult`, `SubstatScore`, `Grade`, `Recommendation`, `MainStatRating`

## Score Pipeline (calcIdealCeiling is the denominator for ALL grades)
1. `scoreSubstats` → per-substat `rollValue = value/maxRoll*100`, `weightedScore = rollValue*weight`
2. `currentScore` = sum of weightedScores
3. `maxPotential` = current + remainingRolls × 100 × best weight *on this artifact*
4. `artifactCeiling` = best this exact 4-stat combo can reach at max level (independent of current rolls)
5. `idealCeiling` = best for this slot/profile with *any* substats (always 4-liner math) — grades = score / idealCeiling

## Grade Thresholds (fraction of idealCeiling)
S ≥ 0.70 · A ≥ 0.50 · B ≥ 0.35 · C ≥ 0.20 · D < 0.20

## Displayed Grade vs Recommendation
- Rolls remaining → displayed `grade` = `potentialGrade`; recommendation = Roll/Fodder
- Maxed (remainingRolls 0) → displayed `grade` = `currentGrade`; recommendation = Keep/Fodder

## Touchpoints
- **data-model.md** — pulls MAX_ROLL_VALUES, SUBSTAT_ROLL_TIERS, MAX_LEVEL/UPGRADES_BY_RARITY
- **ui-and-state.md** — EvalResult.tsx and InventoryPanel.tsx render EvaluationResult

## Gotchas
1. **`poor` main stat hard-forces grade D and Fodder** — `assignGrade` returns D and `assignRecommendation` returns fodder before any score math when `mainStatRating === 'poor'`. A great substat roll won't rescue a wrong-main-stat piece. Where: scorer.ts -> assignGrade / assignRecommendation.
2. **idealCeiling always uses 4-liner math** — `calcIdealCeiling` passes `is3Line=false`, so a 3-liner is graded against the 4-liner ideal (intentional — the ideal is always a 4-liner). Where: scorer.ts -> calcIdealCeiling (~line 102).
3. **idealCeiling excludes the main stat from substat weights** — it filters `stat !== mainStat` before taking the top 4 weights, since a stat can't be both main and sub. Where: scorer.ts -> calcIdealCeiling.
4. **3-liner loses one strengthening upgrade** — `maxStrengtheningUpgrades` and `getRemainingRolls` subtract 1 for `is3Line` because the +4 slot confirms the 4th substat instead of strengthening. The confirm is only pending while `level < 4`. Where: scorer.ts -> getRemainingRolls (~line 17), maxStrengtheningUpgrades.
5. **rollCount is an estimate, not exact** — `estimateRollCount` assumes avg roll = 85% of max tier; it's a heuristic for the roll-count warning, not ground truth. Validator's `findRollCount` is the exact check. Where: scorer.ts -> estimateRollCount.
6. **Validator rounds before comparing** — the game sums raw internal values then rounds for display, so `findRollCount` compares `round(value*10^decimals)` against summed rounded tiers. Don't compare raw floats. Where: validator.ts -> findRollCount.
7. **Roll-count warning is soft / non-blocking** — `validateArtifact.valid` depends only on per-substat formability; `rollCountWarning` is advisory and skipped unless all substats are valid. Where: validator.ts -> validateArtifact.
