import type { Artifact } from '../types/artifact';
import type { BuildProfile } from '../types/build';
import type { EvaluationResult } from '../types/evaluation';
import { evaluateArtifact } from './scorer';
import { projectScores, type ProjectedScores } from './potential';

export type RollVerdict = 'keep-leveling' | 'borderline' | 'stop' | 'done';

export interface RollTracking {
  candidate: EvaluationResult;
  /** The equipped piece in the same slot, or null if nothing is equipped there. */
  equipped: EvaluationResult | null;
  /** The score to beat: the equipped piece's current score (0 if nothing equipped). */
  bar: number;
  /** Bar as a % of the candidate's idealCeiling — used for display alongside projections. */
  barPct: number;
  /** Projected finishing scores (best / realistic / worst). */
  projected: ProjectedScores;
  /** Each projection expressed as a % of idealCeiling. */
  projectedPct: { best: number; realistic: number; worst: number };
  /** Margin of the realistic projection over the bar, as a % of idealCeiling. */
  realisticMarginPct: number;
  verdict: RollVerdict;
  /** Plain-language reason for the verdict. */
  reason: string;
  /** True when the candidate's main stat is wrong for the build (can never be an upgrade). */
  wrongMainStat: boolean;
}

function pct(value: number, ceiling: number): number {
  return ceiling > 0 ? (value / ceiling) * 100 : 0;
}

/**
 * Decides whether a leveling artifact is still worth finishing, judged against
 * the equipped piece in its slot. The question answered is: "given the rolls
 * left, can this still beat what I'm wearing?"
 *
 *  - stop:          even the BEST remaining rolls can't reach the bar (or wrong
 *                   main stat — it can never be an upgrade). Stop leveling.
 *  - keep-leveling: even the WORST remaining rolls already clear the bar, OR the
 *                   realistic projection is comfortably ahead. Keep going.
 *  - borderline:    best-case beats the bar but realistic is at/under it — a
 *                   coin-flip that needs luck. Your call.
 *  - done:          no rolls remain (it's finished); compare current vs bar.
 */
export function trackRoll(
  artifact: Artifact,
  equipped: Artifact | null,
  profile: BuildProfile,
): RollTracking {
  const candidate = evaluateArtifact(artifact, profile);
  const equippedResult = equipped ? evaluateArtifact(equipped, profile) : null;
  const bar = equippedResult?.currentScore ?? 0;
  const ceiling = candidate.idealCeiling;

  const projected = projectScores(candidate);
  const projectedPct = {
    best: pct(projected.best, ceiling),
    realistic: pct(projected.realistic, ceiling),
    worst: pct(projected.worst, ceiling),
  };
  const barPct = pct(bar, ceiling);
  const realisticMarginPct = pct(projected.realistic - bar, ceiling);
  const wrongMainStat = candidate.mainStatRating === 'poor';

  let verdict: RollVerdict;
  let reason: string;

  if (wrongMainStat) {
    verdict = 'stop';
    reason = 'Wrong main stat for this build — it can never be an upgrade.';
  } else if (candidate.remainingRolls === 0) {
    verdict = 'done';
    reason = candidate.currentScore > bar
      ? 'Finished — and it beats your equipped piece. Equip it.'
      : 'Finished — it falls short of your equipped piece. Fodder.';
  } else if (projected.best <= bar) {
    verdict = 'stop';
    reason = 'Even with perfect remaining rolls it can no longer beat your equipped piece.';
  } else if (projected.worst >= bar) {
    verdict = 'keep-leveling';
    reason = 'Already ahead — even the worst remaining rolls keep it above your equipped piece.';
  } else if (projected.realistic > bar) {
    verdict = 'keep-leveling';
    reason = 'On track — the expected finish clears your equipped piece.';
  } else {
    verdict = 'borderline';
    reason = 'A coin flip — it needs above-average rolls to beat your equipped piece.';
  }

  return {
    candidate,
    equipped: equippedResult,
    bar,
    barPct,
    projected,
    projectedPct,
    realisticMarginPct,
    verdict,
    reason,
    wrongMainStat,
  };
}
