import type { Artifact, Substat } from '../types/artifact';
import { SUBSTAT_ROLL_TIERS, DISPLAY_DECIMALS } from '../data/substats';
import { MAX_UPGRADES_BY_RARITY } from '../data/mainStats';

/** Maximum rolls one substat can accumulate = 1 initial roll + all upgrades going to it. */
function maxRollsPerStat(artifact: Artifact): number {
  return 1 + MAX_UPGRADES_BY_RARITY[artifact.rarity];
}

export interface SubstatValidation {
  stat: Substat;
  valid: boolean;
  rollCount: number | null; // null if value can't be formed by any valid combination
  message?: string;
}

export interface ArtifactValidation {
  valid: boolean;
  substats: SubstatValidation[];
  /** Non-blocking warning when estimated total rolls don't match the artifact level. */
  rollCountWarning?: string;
}

/**
 * Checks whether a displayed substat value can be formed by summing N roll tier
 * values for N in [1, maxRolls]. Returns the smallest valid N, or null if impossible.
 *
 * The game sums raw internal values then rounds for display, so we compare
 * round(sum, displayDecimals) against the user's input.
 */
function findRollCount(displayValue: number, stat: Substat, artifact: Artifact, maxRolls: number): number | null {
  const tiers = SUBSTAT_ROLL_TIERS[artifact.rarity][stat];
  const decimals = DISPLAY_DECIMALS[stat];
  const factor = Math.pow(10, decimals);

  // Round to the same precision the game uses so floating-point drift doesn't matter.
  const target = Math.round(displayValue * factor);

  function search(remaining: number, rollsLeft: number): boolean {
    if (rollsLeft === 0) return remaining === 0;
    for (const tier of tiers) {
      const tierRounded = Math.round(tier * factor);
      if (tierRounded <= remaining) {
        if (search(remaining - tierRounded, rollsLeft - 1)) return true;
      }
    }
    return false;
  }

  for (let n = 1; n <= maxRolls; n++) {
    if (search(target, n)) return n;
  }
  return null;
}

/**
 * Full artifact validation:
 * 1. Each substat value must be achievable via valid roll tier combinations.
 * 2. Total estimated rolls should be consistent with the artifact's level (soft warning).
 */
export function validateArtifact(artifact: Artifact): ArtifactValidation {
  const maxRolls = maxRollsPerStat(artifact);
  const substats: SubstatValidation[] = artifact.substats.map(({ stat, value }) => {
    const rollCount = findRollCount(value, stat, artifact, maxRolls);

    if (rollCount === null) {
      const tiers = SUBSTAT_ROLL_TIERS[artifact.rarity][stat];
      const min = tiers[0].toFixed(DISPLAY_DECIMALS[stat]);
      const max = (tiers[tiers.length - 1] * maxRolls).toFixed(DISPLAY_DECIMALS[stat]);
      return {
        stat,
        valid: false,
        rollCount: null,
        message: `Value cannot be formed by any combination of valid rolls (range: ${min}–${max}).`,
      };
    }

    return { stat, valid: true, rollCount };
  });

  // Soft check: total estimated rolls vs what's possible at this level.
  let rollCountWarning: string | undefined;
  const allValid = substats.every(s => s.valid);
  if (allValid) {
    const totalEstimated = substats.reduce((sum, s) => sum + (s.rollCount ?? 0), 0);
    const upgradesDone = Math.floor(artifact.level / 4);
    // For a 3-liner, the +4 upgrade is used to confirm the 4th substat rather than
    // strengthen an existing one, so it doesn't add to the estimated roll total.
    const strengtheningDone = artifact.is3Line
      ? Math.max(0, upgradesDone - 1)
      : upgradesDone;
    const expectedMin = artifact.substats.length;
    const expectedMax = artifact.substats.length + strengtheningDone;

    if (totalEstimated < expectedMin || totalEstimated > expectedMax) {
      rollCountWarning =
        `Estimated rolls (${totalEstimated}) doesn't match a +${artifact.level} ` +
        `${artifact.is3Line ? '3-line ' : ''}artifact ` +
        `(expected ${expectedMin}–${expectedMax}). Double-check your values.`;
    }
  }

  return {
    valid: allValid,
    substats,
    rollCountWarning,
  };
}
