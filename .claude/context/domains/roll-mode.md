# Roll Mode — Upgrade Projection & Roll Tracking

**Last Updated:** 2026-06-24 (added equip-from-roll-mode, undo, total previews)
**Origin:** designed

Pick a scanned artifact ("Roll this →" on a scan candidate row), log each in-game roll via tier buttons in the panel, and it projects where remaining rolls could land (best/realistic/worst) and judges keep-rolling vs. stop, against the equipped piece in the same slot.

## Fast Entry Points
- `src/lib/potential.ts` — `realisticPotential(result)`, `projectScores(result)` → `{best, realistic, worst}`, `AVG_ROLL_QUALITY` (0.85). SINGLE source of the realistic-potential math (pure, no React).
- `src/lib/rollTracker.ts` — `trackRoll(artifact, equipped, profile)` → `RollTracking`; `RollVerdict = 'keep-leveling' | 'borderline' | 'stop' | 'done'` (pure).
- `src/lib/rollEditor.ts` — `applyRoll(artifact, index, rollValue)` → new Artifact (pure); `isRollMaxed`, `maxUpgrades`, `upgradesDone`. Factored out of ArtifactForm.addRollToRow so the form and Roll Mode share identical roll mechanics (first roll into an empty substat sets value w/o level change; later rolls are +4 strengthening upgrades, gated by max).
- `src/components/RollTracker.tsx` — interactive panel: per-substat tier buttons (log rolls; each button previews the resulting total, e.g. `+4.5 (24.0)`) + ↶ Undo + three projection bars + verdict + reason + **"Equip this →"** action. Stateless; logs via `onRoll`, reverts via `onUndo` (`canUndo` gates the button), commits via `onEquip`.
- `src/components/UpgradeScanner.tsx` — `CandidateRow` renders the "Roll this →" button; `onRollThis(artifact, equipped[slot])` prop threads up to App. Accepts `manualEquipped` prop merged into the equipped loadout.
- `src/App.tsx` — owns `rollSession: { artifact, equipped, history } | null` AND `manualEquipped: Partial<Record<ArtifactSlot, Artifact>>`; `startRoll()` (from scanner) seeds a COPY of the candidate with empty history; `rollArtifact()` pushes current state onto `history` then applies; `undoRoll()` pops `history`; `equipPiece()` writes the leveled piece into `manualEquipped[slot]` and closes the session; `<RollTracker>` rendered above `.panels` when a session exists.

## Equip-from-Roll-Mode (no re-scan)
After rolling a piece up, "Equip this →" commits it as the equipped piece for its slot so the scan re-ranks without a fresh import:
- App's `manualEquipped` holds the leveled WORKING COPY (a full Artifact, not a scan id — the leveled version isn't in the scan pool).
- Scanner's `equipped` useMemo merges low→high: `autoEquipped` (from `equippedFromLocation`) → `manualEquipped` (App) → `overrides` (scanner's own per-slot dropdown). So an in-scanner pick still wins over a Roll-Mode equip.
- Session-scoped: `manualEquipped` is cleared on re-import, profile switch, and delete (NOT persisted to localStorage).
- The scanner's `a.id !== equippedArtifact?.id` candidate filter drops the original +0 from candidates because the working copy keeps the same `id`.

## Projection Model
All three projections share the SAME `currentScore` base; they differ only in how remaining rolls are assumed to land:
- **best** = `scorer.maxPotential` — all remaining rolls → highest-weighted substat at max tier.
- **realistic** = rolls spread across all 4 substats at `AVG_ROLL_QUALITY`.
- **worst** = all remaining rolls → LOWEST-weighted substat at max tier.

With 0 remaining rolls, all three collapse to `currentScore`. Where: potential.ts -> projectScores.

## Verdict Order (trackRoll)
Evaluated top-to-bottom; first match wins:
1. wrong main stat (`mainStatRating === 'poor'`) → `stop` (can never be an upgrade)
2. `remainingRolls === 0` → `done`
3. `best <= bar` → `stop` (core "stop leveling" signal)
4. `worst >= bar` → `keep-leveling`
5. `realistic > bar` → `keep-leveling`
6. else → `borderline`

## Touchpoints
- **scanner.md** — same asymmetric comparison (candidate projection vs equipped current); scanner.ts imports `realisticPotential` from potential.ts.
- **scoring.md** — projections key off `EvaluationResult` (currentScore, maxPotential).
- **ui-and-state.md** — RollTracker wired in App.tsx above the `.panels` row; scanner's "Roll this →" starts the session.
- **ArtifactForm** — `addRollToRow` and `rollEditor.applyRoll` are the same mechanic; keep them in sync (ideally form adopts applyRoll too).

## Gotchas
1. **Roll Mode is scan-driven, not form-driven** — you START it from a scan candidate's "Roll this →" button; it does NOT auto-derive from the ArtifactForm/EvalResult. App only renders it when a `rollSession` exists. The equipped bar comes from the scanner's resolved `equipped[slot]` at the moment you click (so it respects the scanner's character pick / per-slot overrides). Where: UpgradeScanner.tsx -> CandidateRow onRoll; App.tsx -> startRoll/rollSession.
2. **The session artifact is a deep-ish copy** — `startRoll` copies the artifact and its substats so logging rolls never mutates the imported inventory. Where: App.tsx -> startRoll.
3. **The bar-to-beat is the equipped piece's CURRENT score** (what you wear now), not its potential — same asymmetric-by-design comparison the scanner uses. If nothing is equipped in the slot, bar = 0, so anything clears it. Where: rollTracker.ts -> trackRoll.
4. **`best <= bar ⇒ stop` is the core stop signal** — even the dream-roll outcome can't beat the equipped piece, so keep ordering 1→6 intact; reordering changes verdicts. Where: rollTracker.ts -> trackRoll.
5. **realisticPotential math lives in potential.ts; roll-edit mechanics in rollEditor.ts** — scanner.ts imports realisticPotential; RollTracker + ArtifactForm should share rollEditor.applyRoll. Do not reintroduce local copies. Where: potential.ts, rollEditor.ts.
6. **Undo is a linear back-stack in App, not in RollTracker** — RollTracker is stateless; the full undo history lives on `rollSession.history` in App. Each roll snapshots the WHOLE artifact (values + level), so undo reverts the +4 level bump too. No redo: logging a new roll after undo discards the forward branch. Where: App.tsx -> rollArtifact/undoRoll.
