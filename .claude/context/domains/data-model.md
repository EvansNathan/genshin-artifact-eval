# Data Model & Game Data

**Last Updated:** 2026-06-23
**Origin:** seeded

Types and the static Genshin game-data tables. The single source of truth for roll tiers, rarities, and valid stats.

## Fast Entry Points
- `src/types/artifact.ts` — `Artifact`, `ArtifactSlot`, `MainStat`, `Substat`, `SubstatEntry`, `Rarity`
- `src/types/build.ts` — `BuildProfile`, `SubstatWeights`, `MainStatPreferences`
- `src/types/evaluation.ts` — `EvaluationResult` and friends (see scoring.md)
- `src/data/substats.ts` — `SUBSTAT_ROLL_TIERS` (the source table), `MAX_ROLL_VALUES`, `DISPLAY_DECIMALS`, `SUBSTAT_LABELS`, `IS_PERCENT`
- `src/data/mainStats.ts` — `VALID_MAIN_STATS`, `MAIN_STAT_LABELS`, `SLOT_LABELS`, `MAX_LEVEL_BY_RARITY`, `MAX_UPGRADES_BY_RARITY`
- `src/data/characters.ts` — `CHARACTER_PROFILES` (~10 preset BuildProfiles)

## Key Structural Facts
- `BuildProfile` is the central abstraction — presets and user customs are the *same type*. Distinguished by `isCustom`.
- `SUBSTAT_ROLL_TIERS` keyed `Record<Rarity, Record<Substat, number[]>>`, ordered low→high. 1★ has 2 tiers, 2★ has 3, 3–5★ have 4.
- Substat keys: hp, hp%, atk, atk%, def, def%, er, em, cr, cd. MainStat adds elemental %s, phys%, hb.

## Touchpoints
- **scoring.md** — scorer/validator consume every table here
- **ui-and-state.md** — forms read VALID_MAIN_STATS, labels, tiers

## Gotchas
1. **MAX_ROLL_VALUES is derived, not hand-written** — it's computed at module load as the last (highest) tier of each SUBSTAT_ROLL_TIERS entry. To change a max roll, edit the tier table, not MAX_ROLL_VALUES. Where: substats.ts -> MAX_ROLL_VALUES IIFE (~line 75).
2. **Substats are a strict subset of MainStats** — `Substat` excludes elemental DMG%, phys%, and healing bonus, which can only be main stats. Goblet/circlet-only mains never appear as substats. Where: types/artifact.ts; data/mainStats.ts -> VALID_MAIN_STATS.
3. **DISPLAY_DECIMALS drives rounding everywhere** — percent stats show 1 decimal, flat stats and EM show 0. Validator and display formatting both key off this; changing it shifts validation tolerance. Where: substats.ts -> DISPLAY_DECIMALS.
4. **Flower/feather mains are fixed** — VALID_MAIN_STATS gives flower=['hp'], feather=['atk']; scorer treats these slots as always-ideal. Where: mainStats.ts -> VALID_MAIN_STATS; scorer.ts -> rateMainStat.
