# Glossary

**Last Updated:** 2026-06-23
**Origin:** seeded

## Terms

- **RV (Roll Value)** — `value / MAX_ROLL_VALUE[rarity][stat] * 100`. A substat's value as a % of its best possible single-stat max. Weighted by the build's substat weight (0–1).
- **idealCeiling** — best possible weighted score for a slot/profile with *any* substat combo; the common denominator all grades divide by. Always computed with 4-liner math.
- **artifactCeiling** — best *this specific 4-stat combo* can reach at max level, independent of current rolls.
- **maxPotential** — current score + remaining rolls all hitting the best substat *already on this artifact*.
- **3-liner** — artifact that started with 3 substats; the +4 upgrade confirms the 4th instead of strengthening, so it gets one fewer strengthening roll (8 vs 9 at +20). Tracked by `Artifact.is3Line`.
- **GOOD** — "Genshin Open Object Description", the JSON export format (from Inventory Kamera etc.) consumed by `parseGOOD`.

## Acronyms

- **RV** — Roll Value (see above)
- **EM / ER / CR / CD** — Elemental Mastery / Energy Recharge / CRIT Rate / CRIT DMG
- **HMR** — Hot Module Replacement (Vite dev server)

## Disambiguation

- **"weight"** — in `SubstatWeights`/BuildProfile it's the build's 0–1 importance for a stat. In `SubstatScore.weight` it's that same value copied onto the scored substat. Not a UI/font weight.
- **"ceiling"** — three distinct ones exist (idealCeiling, artifactCeiling, maxPotential). Don't conflate; see scoring.md pipeline.
- **"grade"** — `EvaluationResult.grade` is the *displayed* grade (potentialGrade if rolls remain, else currentGrade), distinct from `currentGrade`/`potentialGrade` fields.
