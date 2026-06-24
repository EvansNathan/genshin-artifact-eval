# Data Model & Game Data

**Last Updated:** 2026-06-23
**Origin:** seeded

Types and the static Genshin game-data tables. The single source of truth for roll tiers, rarities, and valid stats.

## Fast Entry Points
- `src/types/artifact.ts` — `Artifact`, `ArtifactSlot`, `MainStat`, `Substat`, `SubstatEntry`, `Rarity`
- `src/types/build.ts` — `BuildProfile`, `SubstatWeights`, `MainStatPreferences`, `SubstatTiers` (ideal/good/minor); BuildProfile carries both `substatTiers` and derived `substatWeights`
- `src/data/characters.ts` — `tiersToWeights()`, `TIER_WEIGHTS` (ideal 1.0 / good 0.6 / minor 0.3), `GOOD_LOCATION_BY_ID`
- `src/types/evaluation.ts` — `EvaluationResult` and friends (see scoring.md)
- `src/data/substats.ts` — `SUBSTAT_ROLL_TIERS` (the source table), `MAX_ROLL_VALUES`, `DISPLAY_DECIMALS`, `SUBSTAT_LABELS`, `IS_PERCENT`
- `src/data/mainStats.ts` — `VALID_MAIN_STATS`, `MAIN_STAT_LABELS`, `SLOT_LABELS`, `MAX_LEVEL_BY_RARITY`, `MAX_UPGRADES_BY_RARITY`
- `src/data/characters.ts` — `CHARACTER_PROFILES` (~43 presets, researched from KQM/Game8 — not training data) — a character's preset build
- `src/data/characters.ts` — `GOOD_LOCATION_BY_ID` — map characterId → GOOD location for equipped detection
- `src/data/sets.ts` — `ARTIFACT_SETS`, `ARTIFACT_SET_OPTIONS`, `setLabel()` — artifact set list / GOOD set keys / set labels

## Key Structural Facts
- `BuildProfile` is the central abstraction — presets and user customs are the *same type*. Distinguished by `isCustom`.
- `BuildProfile` carries `setRequirement` ({mode:'none'|'4pc'|'2pc2pc'}) and `equippedLocation` (GOOD location key, persisted for custom profiles). `Artifact` carries `location` (GOOD equipped-to character key).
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
5. **substatWeights is DERIVED from substatTiers — never edit weights directly** — `substatTiers` is the authoritative user-facing model. `tiersToWeights()` regenerates `substatWeights` on preset build, on profile add/update (store/profiles.tsx), and on load-migration. Hand-edits to substatWeights get overwritten. Where: data/characters.ts -> tiersToWeights; store/profiles.tsx -> addProfile/updateProfile/migrateProfile.
6. **Old localStorage customs are migrated on load** — pre-tier customs only had `substatWeights`; `migrateProfile` reconstructs `substatTiers` by bucketing weight values against tier cutoffs. Where: store/profiles.tsx -> migrateProfile, loadCustomProfiles.
7. **Some characters scale off DEF or HP, not ATK — presets encode this** — Chiori/Kachina/Yun Jin use DEF% sands+goblet; Mualani/Columbina/Layla/Barbara/Chevreuse use HP%. Don't "fix" a DEF/HP preset assuming ATK. Where: data/characters.ts (per-preset substatTiers + mainStatPreferences).
8. **Lunar-Charged characters (Flins, Ineffa) use ATK%-or-EM goblet, never elemental DMG%** — Lunar damage does not scale from DMG% bonuses, so an element% goblet is a trap. Goblet is ATK% OR EM (not just ATK%): Ineffa stacks ATK% to ~2000 ATK, then EM is a real secondary (her burst converts 6% ATK→team EM; Gilded Dreams is a damage set). Priority CRIT > ATK% > EM > ER. Verified vs KQM/Game8 2026-06. Where: data/characters.ts -> flins, ineffa presets.
