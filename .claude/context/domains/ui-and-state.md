# UI & State

**Last Updated:** 2026-06-23
**Origin:** seeded

React layer: App wiring, profile store, single-artifact form/result, and bulk inventory import.

## Fast Entry Points
- `src/App.tsx` — root: profile selector, wires ArtifactForm → evaluateArtifact → EvalResult; owns import file-picker (`handleImportFile`)
- `src/main.tsx` — mounts `<ProfilesProvider><App/>` into `#root`
- `src/store/profiles.tsx` — `ProfilesProvider`, `useProfiles()` — Context + localStorage
- `src/components/ArtifactForm.tsx` — artifact entry incl. roll-tier buttons
- `src/components/EvalResult.tsx` — single-artifact result display
- `src/components/ProfileEditor.tsx` — create/edit/delete custom BuildProfiles (modal); Set Requirement section (none/4pc/2+2 + set dropdown from `src/data/sets.ts` ARTIFACT_SET_OPTIONS); substats edited as Ideal/Good/Minor tier chips
- `src/components/UpgradeScanner.tsx` — equipped-character dropdown (from `locationsInScan`), visual 5-slot equipped loadout strip, Strictness selector (strict/medium/lenient), Enforce-set toggle
- `src/components/InventoryPanel.tsx` — bulk import table (sort/filter by slot/rec/set, grade summary)
- `src/lib/goodImporter.ts` — `parseGOOD(raw)` → `ImportResult` (GOOD-format JSON → Artifact[])
- `src/index.css` — ALL styles live here (App.css is intentionally empty)

## Data Flow
- Profiles: `CHARACTER_PROFILES` (presets) + localStorage customs, concatenated in ProfilesProvider. Persisted via `useEffect` on every change.
- Import: file picker → `FileReader` → `JSON.parse` → `parseGOOD` → InventoryPanel maps each Artifact through `evaluateArtifact`.
- Equipped-character link: UpgradeScanner picker → App.tsx `onLinkCharacter` → `updateProfile(equippedLocation)` persists the GOOD location onto custom profiles.

## Touchpoints
- **scoring.md** — both result views consume EvaluationResult
- **data-model.md** — forms/import map to Artifact/BuildProfile types

## Gotchas
1. **All CSS is in `src/index.css`** — App.css is intentionally empty. Don't add a new stylesheet; add rules to index.css. Where: src/index.css.
2. **localStorage key is `gae_custom_profiles`** — only *custom* profiles are stored; presets always come from code. Corrupt/missing JSON falls back to `[]` silently. Where: profiles.tsx -> STORAGE_KEY, loadCustomProfiles.
3. **`addProfile` force-sets `isCustom: true`** — caller's value is overridden, so a profile saved through the store is always custom regardless of the passed object. Where: profiles.tsx -> addProfile.
4. **GOOD import defaults `is3Line: false`** — GOOD format doesn't encode 3-vs-4-liner, so imports slightly over-estimate the ceiling (fine for screening, not exact). Where: goodImporter.ts -> parseGOOD (~line 147).
5. **GOOD slot/stat keys are remapped** — GOOD uses `plume`→feather and keys like `critRate_`, `eleMas`, `enerRech_`. parseGOOD has STAT_MAP/SLOT_MAP incl. alt short-forms (`pyro_dmg_` vs `pyro_dmgBonus_`). Unknown keys → warning + skip, not a crash. Where: goodImporter.ts -> STAT_MAP, SLOT_MAP.
6. **Substats restricted on import** — only the 10 real substats (VALID_SUBSTATS set) are accepted as substats; heal_/elemental% appearing as a substat is warned and ignored. Where: goodImporter.ts -> VALID_SUBSTATS.
7. **`is3Line` is set explicitly in the form, not inferred** — the new Genshin preview shows all 4 stats at +0, so substat count no longer tells you 3- vs 4-liner. Where: ArtifactForm.tsx.
8. **Roll-tier buttons: first click ≠ upgrade** — first click on an empty substat sets the initial roll and does NOT increment level; later clicks add a roll and bump level +4. Disabled at `upgradesDone >= maxUpgrades` (maxUpgrades accounts for is3Line). Where: ArtifactForm.tsx.
