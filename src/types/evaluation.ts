import type { Artifact, Substat } from './artifact';
import type { BuildProfile } from './build';

export interface SubstatScore {
  stat: Substat;
  value: number;
  /** value / maxRollValue expressed as 0–100 */
  rollValue: number;
  /** rollValue * substatWeight */
  weightedScore: number;
  /** Estimated number of rolls into this substat */
  rollCount: number;
  weight: number;
}

export type MainStatRating = 'ideal' | 'acceptable' | 'poor';
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';
export type Recommendation = 'keep' | 'roll' | 'fodder';

export interface EvaluationResult {
  artifact: Artifact;
  profile: BuildProfile;
  substats: SubstatScore[];

  /** Weighted RV score of substats at their current values. */
  currentScore: number;
  /**
   * Best achievable score with remaining rolls: current + all remaining rolls
   * hitting the highest-weighted substat actually on this artifact at max tier.
   */
  maxPotential: number;
  /**
   * Absolute ceiling for this specific 4-stat combination at max level.
   * Assumes: 1 initial roll each at max tier + all upgrades into the best stat at max tier.
   * Does not depend on current roll values.
   */
  artifactCeiling: number;
  /**
   * Theoretical best score for this slot/profile with any substat combo.
   * All scores are expressed as a fraction of this for grading.
   */
  idealCeiling: number;

  remainingRolls: number;
  mainStatRating: MainStatRating;

  /** Grade for the current score vs idealCeiling. */
  currentGrade: Grade;
  /** Grade for maxPotential vs idealCeiling. Equal to currentGrade when remainingRolls = 0. */
  potentialGrade: Grade;
  /** Primary displayed grade: potentialGrade if rolls remain, currentGrade if maxed. */
  grade: Grade;

  recommendation: Recommendation;
}
