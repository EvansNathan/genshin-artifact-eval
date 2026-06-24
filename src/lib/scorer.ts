import type { Artifact, MainStat, Rarity } from '../types/artifact';
import type { BuildProfile } from '../types/build';
import type { EvaluationResult, Grade, MainStatRating, Recommendation, SubstatScore } from '../types/evaluation';
import { MAX_ROLL_VALUES } from '../data/substats';
import { MAX_LEVEL_BY_RARITY, MAX_UPGRADES_BY_RARITY } from '../data/mainStats';

/**
 * Returns the number of substat-strengthening upgrades remaining.
 * Upgrades occur every +4 levels. For a 3-liner, the +4 upgrade is consumed
 * confirming the 4th substat rather than strengthening an existing one —
 * this is true even with the new preview system where the 4th stat is visible
 * at +0, because the confirm-slot still happens at +4.
 */
export function getRemainingRolls(artifact: Artifact): number {
  const maxLevel = MAX_LEVEL_BY_RARITY[artifact.rarity];
  const upgradesTotal = Math.floor((maxLevel - artifact.level) / 4);
  const confirmPending = artifact.is3Line && artifact.level < 4 ? 1 : 0;
  return Math.max(0, upgradesTotal - confirmPending);
}

/**
 * Total strengthening upgrades available to this artifact type at max level.
 * 3-liners get one fewer than 4-liners because one slot is used to confirm
 * the 4th substat.
 */
function maxStrengtheningUpgrades(rarity: Rarity, is3Line: boolean): number {
  return MAX_UPGRADES_BY_RARITY[rarity] - (is3Line ? 1 : 0);
}

/**
 * Estimates how many upgrade rolls went into a substat value.
 * Assumes the average roll is ~85% of max value (midpoint of tier spread).
 */
function estimateRollCount(value: number, stat: Artifact['substats'][number]['stat'], rarity: Artifact['rarity']): number {
  const avgRollValue = MAX_ROLL_VALUES[rarity][stat] * 0.85;
  return Math.max(1, Math.round(value / avgRollValue));
}

function scoreSubstats(artifact: Artifact, profile: BuildProfile): SubstatScore[] {
  return artifact.substats.map(({ stat, value }) => {
    const maxRoll = MAX_ROLL_VALUES[artifact.rarity][stat];
    const weight = profile.substatWeights[stat] ?? 0;
    const rollValue = (value / maxRoll) * 100;
    const weightedScore = rollValue * weight;
    const rollCount = estimateRollCount(value, stat, artifact.rarity);

    return { stat, value, rollValue, weightedScore, rollCount, weight };
  });
}

function rateMainStat(artifact: Artifact, profile: BuildProfile): MainStatRating {
  const { slot, mainStat } = artifact;

  // Flower and Feather always have fixed main stats — always ideal.
  if (slot === 'flower' || slot === 'feather') return 'ideal';

  const prefs = profile.mainStatPreferences[slot as 'sands' | 'goblet' | 'circlet'];
  if (!prefs || prefs.length === 0) return 'acceptable';

  const idx = prefs.indexOf(mainStat);
  if (idx === 0) return 'ideal';
  if (idx > 0) return 'acceptable';
  return 'poor';
}

function calcCurrentScore(substats: SubstatScore[]): number {
  return substats.reduce((sum, s) => sum + s.weightedScore, 0);
}

/**
 * Best possible score with remaining rolls: current score plus all remaining
 * rolls hitting the highest-weighted substat actually on this artifact at max tier.
 */
function calcMaxPotential(
  currentScore: number,
  substats: SubstatScore[],
  remainingRolls: number,
): number {
  const bestWeight = Math.max(0, ...substats.map(s => s.weight));
  return currentScore + remainingRolls * 100 * bestWeight;
}

/**
 * Absolute ceiling for this specific substat combination at max level.
 * Assumes all initial rolls at max tier + all strengthening upgrades into the
 * best stat at max tier. 3-liners get one fewer strengthening upgrade.
 */
function calcArtifactCeiling(substats: SubstatScore[], rarity: Rarity, is3Line: boolean): number {
  const upgrades = maxStrengtheningUpgrades(rarity, is3Line);
  const weights = substats.map(s => s.weight).sort((a, b) => b - a);
  while (weights.length < 4) weights.push(0);
  const [w1, w2, w3, w4] = weights;
  return 100 * ((1 + upgrades) * w1 + w2 + w3 + w4);
}

/**
 * Theoretical best score for this slot/profile with any substat combo.
 * Top 4 substat weights (excluding the main stat) × ideal roll distribution.
 * Uses 4-liner math as the reference — the ideal is always a 4-liner.
 */
function calcIdealCeiling(profile: BuildProfile, mainStat: MainStat, rarity: Rarity): number {
  const upgrades = maxStrengtheningUpgrades(rarity, false); // ideal is always 4-liner
  const weights = (Object.entries(profile.substatWeights) as [string, number][])
    .filter(([stat]) => stat !== mainStat)
    .map(([, w]) => w)
    .sort((a, b) => b - a);
  while (weights.length < 4) weights.push(0);
  const [w1, w2, w3, w4] = weights;
  return 100 * ((1 + upgrades) * w1 + w2 + w3 + w4);
}

function gradeFromPercent(percent: number): Grade {
  if (percent >= 0.70) return 'S';
  if (percent >= 0.50) return 'A';
  if (percent >= 0.35) return 'B';
  if (percent >= 0.20) return 'C';
  return 'D';
}

function assignGrade(score: number, idealCeiling: number, mainStatRating: MainStatRating): Grade {
  if (mainStatRating === 'poor' || idealCeiling === 0) return 'D';
  return gradeFromPercent(score / idealCeiling);
}

function assignRecommendation(
  currentGrade: Grade,
  potentialGrade: Grade,
  remainingRolls: number,
  mainStatRating: MainStatRating,
): Recommendation {
  if (mainStatRating === 'poor') return 'fodder';
  if (remainingRolls === 0) {
    return (currentGrade === 'S' || currentGrade === 'A') ? 'keep' : 'fodder';
  }
  // Not maxed: decide based on what this artifact could become
  return (potentialGrade === 'S' || potentialGrade === 'A' || potentialGrade === 'B') ? 'roll' : 'fodder';
}

export function evaluateArtifact(artifact: Artifact, profile: BuildProfile): EvaluationResult {
  const substats = scoreSubstats(artifact, profile);
  const currentScore = calcCurrentScore(substats);
  const remainingRolls = getRemainingRolls(artifact);
  const maxPotential = calcMaxPotential(currentScore, substats, remainingRolls);
  const artifactCeiling = calcArtifactCeiling(substats, artifact.rarity, artifact.is3Line);
  const idealCeiling = calcIdealCeiling(profile, artifact.mainStat, artifact.rarity);
  const mainStatRating = rateMainStat(artifact, profile);

  const currentGrade = assignGrade(currentScore, idealCeiling, mainStatRating);
  const potentialGrade = remainingRolls > 0
    ? assignGrade(maxPotential, idealCeiling, mainStatRating)
    : currentGrade;
  const grade = remainingRolls > 0 ? potentialGrade : currentGrade;

  const recommendation = assignRecommendation(currentGrade, potentialGrade, remainingRolls, mainStatRating);

  return {
    artifact,
    profile,
    substats,
    currentScore,
    maxPotential,
    artifactCeiling,
    idealCeiling,
    remainingRolls,
    mainStatRating,
    currentGrade,
    potentialGrade,
    grade,
    recommendation,
  };
}
