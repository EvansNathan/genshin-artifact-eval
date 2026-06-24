import type { EvaluationResult } from '../types/evaluation';

/**
 * Projected finishing scores for an artifact that still has rolls remaining.
 * All three share the same `currentScore` base and differ only in how the
 * remaining rolls are assumed to land.
 */
export interface ProjectedScores {
  /** Every remaining roll hits the highest-weighted substat at max tier. Same as scorer.maxPotential. */
  best: number;
  /**
   * Remaining rolls spread randomly across the 4 substats at average quality —
   * the expected real-world outcome.
   */
  realistic: number;
  /** Every remaining roll hits the lowest-weighted substat at max tier (unlucky). */
  worst: number;
}

/** Average roll quality as a fraction of max tier (rolls aren't always max). */
export const AVG_ROLL_QUALITY = 0.85;

/**
 * Realistic (expected) potential for an artifact, as opposed to the scorer's
 * `maxPotential` which assumes every remaining roll hits the single best substat
 * at max tier. Each remaining upgrade lands on a random one of the four substats,
 * so its expected weighted value is the AVERAGE weight across the substats, at
 * average roll quality. This stops a fresh +0 with one good substat from looking
 * like a guaranteed upgrade over a finished, well-rolled piece.
 */
export function realisticPotential(result: EvaluationResult): number {
  const subs = result.substats;
  if (subs.length === 0) return result.currentScore;
  const avgWeight = subs.reduce((sum, s) => sum + s.weight, 0) / subs.length;
  const expectedPerRoll = 100 * AVG_ROLL_QUALITY * avgWeight;
  return result.currentScore + result.remainingRolls * expectedPerRoll;
}

/**
 * Best / realistic / worst projected finishing scores. `best` reuses the
 * scorer's maxPotential; `worst` assumes every remaining roll lands on the
 * artifact's lowest-weighted substat at max tier. With 0 remaining rolls all
 * three collapse to currentScore.
 */
export function projectScores(result: EvaluationResult): ProjectedScores {
  const subs = result.substats;
  const worstWeight = subs.length ? Math.min(...subs.map(s => s.weight)) : 0;
  return {
    best: result.maxPotential,
    realistic: realisticPotential(result),
    worst: result.currentScore + result.remainingRolls * 100 * worstWeight,
  };
}
