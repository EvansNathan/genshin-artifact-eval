import type { Artifact, Substat } from '../types/artifact';
import { MAX_LEVEL_BY_RARITY, MAX_UPGRADES_BY_RARITY } from '../data/mainStats';
import { DISPLAY_DECIMALS } from '../data/substats';

/**
 * Upgrades already applied to this artifact (one per +4 levels). Mirrors the
 * form's `Math.floor(level / 4)`.
 */
export function upgradesDone(artifact: Artifact): number {
  return Math.floor(artifact.level / 4);
}

/**
 * Strengthening upgrades available to this artifact. 3-liners get one fewer
 * because the +4 slot confirms the 4th substat instead of strengthening.
 */
export function maxUpgrades(artifact: Artifact): number {
  return MAX_UPGRADES_BY_RARITY[artifact.rarity] - (artifact.is3Line ? 1 : 0);
}

/** True when no more strengthening rolls can be added. */
export function isRollMaxed(artifact: Artifact): boolean {
  return upgradesDone(artifact) >= maxUpgrades(artifact);
}

/**
 * Adds a roll of `rollValue` to the substat at `index`, returning a new Artifact.
 * Mirrors ArtifactForm.addRollToRow: the FIRST roll into an empty-valued substat
 * just sets its value (no level change); any subsequent roll is a strengthening
 * upgrade that bumps level by +4. Once max upgrades are reached, strengthening
 * rolls are rejected and the artifact is returned unchanged.
 *
 * Pure — does not mutate the input.
 */
export function applyRoll(artifact: Artifact, index: number, rollValue: number): Artifact {
  const sub = artifact.substats[index];
  if (!sub) return artifact;

  const isInitialRoll = sub.value === 0;
  if (!isInitialRoll && isRollMaxed(artifact)) return artifact;

  const dec = DISPLAY_DECIMALS[sub.stat as Substat];
  const nextValue = parseFloat((sub.value + rollValue).toFixed(Math.max(2, dec)));

  const substats = artifact.substats.map((s, i) =>
    i === index ? { ...s, value: nextValue } : s,
  );
  const level = isInitialRoll
    ? artifact.level
    : Math.min(artifact.level + 4, MAX_LEVEL_BY_RARITY[artifact.rarity]);

  return { ...artifact, substats, level };
}
