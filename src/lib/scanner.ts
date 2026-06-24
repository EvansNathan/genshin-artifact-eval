import type { Artifact, ArtifactSlot } from '../types/artifact';
import type { BuildProfile } from '../types/build';
import type { EvaluationResult } from '../types/evaluation';
import { evaluateArtifact } from './scorer';
import { inferOffPieceSlot, setEligibility } from './sets';

export type UpgradeVerdict = 'likely' | 'maybe' | 'fodder';

export interface ScanCandidate {
  result: EvaluationResult;
  /**
   * Candidate's max potential minus the equipped piece's current score, as a
   * percentage of idealCeiling (positive = candidate could surpass equipped).
   */
  marginPct: number;
  verdict: UpgradeVerdict;
  /** True when this piece is off-set and only qualifies via the off-piece slot. */
  isOffPiece: boolean;
  /** True when set filtering is on and this piece's set disqualifies it for the slot. */
  offSetBlocked: boolean;
}

export interface SlotScan {
  slot: ArtifactSlot;
  /** The currently-equipped piece's evaluation, or null if nothing is equipped. */
  equipped: EvaluationResult | null;
  /** Equipped piece's current score as a % of idealCeiling (the bar to beat). */
  equippedPct: number;
  /** True when this slot is the build's off-piece (any set allowed). */
  isOffPieceSlot: boolean;
  /** Candidates sorted best-first by marginPct. */
  candidates: ScanCandidate[];
}

export interface ScanReport {
  profile: BuildProfile;
  slots: SlotScan[];
  /** Count of candidates across all slots that are 'likely' upgrades. */
  likelyCount: number;
  /** The inferred off-piece slot, or null if it couldn't be determined. */
  offPieceSlot: ArtifactSlot | null;
}

export interface ScanOptions {
  /** When true (default), off-set pieces in committed slots are forced to fodder. */
  enforceSet?: boolean;
  /** How aggressively to call something a 'likely' upgrade. Default 'medium'. */
  strictness?: Strictness;
}

const SLOT_ORDER: ArtifactSlot[] = ['flower', 'feather', 'sands', 'goblet', 'circlet'];

export type Strictness = 'strict' | 'medium' | 'lenient';

/**
 * Verdict thresholds per strictness level.
 *  - likelyMargin: candidate's potential must beat equipped by at least this much
 *    (as a % of idealCeiling) to be 'likely'.
 *  - maybeMargin: floor for 'maybe'; below it is 'fodder'.
 *  - minAbsolute: candidate's own potential must also reach this % of idealCeiling
 *    to be 'likely' — stops a mediocre piece ranking high just because the equipped
 *    piece is bad. 0 disables the absolute-quality gate.
 *
 * margin = (candidate.maxPotential - equippedCurrent) / candidate.idealCeiling * 100
 */
const STRICTNESS_THRESHOLDS: Record<Strictness, { likelyMargin: number; maybeMargin: number; minAbsolute: number }> = {
  strict:  { likelyMargin: 15, maybeMargin: 5,  minAbsolute: 55 },
  medium:  { likelyMargin: 10, maybeMargin: 0,  minAbsolute: 0 },
  lenient: { likelyMargin: 5,  maybeMargin: -5, minAbsolute: 0 },
};

function pct(value: number, ceiling: number): number {
  return ceiling > 0 ? (value / ceiling) * 100 : 0;
}

/** Average roll quality as a fraction of max tier (rolls aren't always max). */
const AVG_ROLL_QUALITY = 0.85;

/**
 * Realistic (expected) potential for an artifact, as opposed to the scorer's
 * `maxPotential` which assumes every remaining roll hits the single best substat
 * at max tier. Each remaining upgrade lands on a random one of the four substats,
 * so its expected weighted value is the AVERAGE weight across the substats, at
 * average roll quality. This stops a fresh +0 with one good substat from looking
 * like a guaranteed upgrade over a finished, well-rolled piece.
 */
function realisticPotential(result: EvaluationResult): number {
  const subs = result.substats;
  if (subs.length === 0) return result.currentScore;
  const avgWeight = subs.reduce((sum, s) => sum + s.weight, 0) / subs.length;
  const expectedPerRoll = 100 * AVG_ROLL_QUALITY * avgWeight;
  return result.currentScore + result.remainingRolls * expectedPerRoll;
}

function verdictFor(marginPct: number, candidatePotentialPct: number, strictness: Strictness): UpgradeVerdict {
  const t = STRICTNESS_THRESHOLDS[strictness];
  if (marginPct >= t.likelyMargin && candidatePotentialPct >= t.minAbsolute) return 'likely';
  if (marginPct >= t.maybeMargin) return 'maybe';
  return 'fodder';
}

/**
 * Compares scanned inventory artifacts against an equipped loadout for one
 * character, slot by slot. A candidate is judged by whether its max potential
 * (fully leveled) could surpass the equipped piece's current score.
 *
 * @param inventory  Candidate artifacts to screen (typically the scan, minus equipped).
 * @param equipped   The character's currently-equipped pieces, keyed by slot.
 * @param profile    The build profile to score against.
 */
export function scanForUpgrades(
  inventory: Artifact[],
  equipped: Partial<Record<ArtifactSlot, Artifact>>,
  profile: BuildProfile,
  options: ScanOptions = {},
): ScanReport {
  const enforceSet = options.enforceSet ?? true;
  const strictness = options.strictness ?? 'medium';
  const req = profile.setRequirement;
  // Which slot is the build's free off-piece — inferred from the equipped loadout.
  const offPieceSlot = enforceSet ? inferOffPieceSlot(equipped, req) : null;

  const slots: SlotScan[] = SLOT_ORDER.map(slot => {
    const equippedArtifact = equipped[slot];
    const equippedResult = equippedArtifact ? evaluateArtifact(equippedArtifact, profile) : null;
    // Bar to beat: the equipped piece's CURRENT score (what you have right now).
    // If nothing is equipped, the bar is 0 — anything usable is an upgrade.
    const equippedCurrent = equippedResult?.currentScore ?? 0;

    const candidates: ScanCandidate[] = inventory
      .filter(a => a.slot === slot && a.id !== equippedArtifact?.id)
      .map(a => {
        const result = evaluateArtifact(a, profile);
        // Realistic expected outcome, not the dream-roll ceiling — see realisticPotential.
        const candPotential = realisticPotential(result);
        const marginPct = pct(candPotential - equippedCurrent, result.idealCeiling);
        const candidatePotentialPct = pct(candPotential, result.idealCeiling);

        // Set filtering: an off-set piece in a committed slot can't help the build.
        const { eligible, isOffPiece } = enforceSet
          ? setEligibility(a, slot, req, offPieceSlot)
          : { eligible: true, isOffPiece: false };
        const offSetBlocked = enforceSet && !eligible;

        // A wrong main stat is never an upgrade regardless of substats — a Geo
        // goblet can't replace a Pyro goblet on a Pyro DPS. The scorer already
        // flags this as 'poor'. Both that and an off-set block force fodder.
        const verdict: UpgradeVerdict =
          result.mainStatRating === 'poor' || offSetBlocked
            ? 'fodder'
            : verdictFor(marginPct, candidatePotentialPct, strictness);

        return { result, marginPct, verdict, isOffPiece, offSetBlocked };
      })
      .sort((a, b) => b.marginPct - a.marginPct);

    return {
      slot,
      equipped: equippedResult,
      equippedPct: equippedResult ? pct(equippedResult.currentScore, equippedResult.idealCeiling) : 0,
      isOffPieceSlot: slot === offPieceSlot,
      candidates,
    };
  });

  const likelyCount = slots.reduce(
    (sum, s) => sum + s.candidates.filter(c => c.verdict === 'likely').length,
    0,
  );

  return { profile, slots, likelyCount, offPieceSlot };
}

/**
 * Distinct equipped-to locations present in a scan, with piece counts, sorted
 * by count desc then name. Drives the scanner's "equipped character" picker so
 * it always matches whatever naming the user's scanner tool emits.
 */
export function locationsInScan(artifacts: Artifact[]): { location: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const a of artifacts) {
    if (!a.location) continue;
    counts.set(a.location, (counts.get(a.location) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count || a.location.localeCompare(b.location));
}

/**
 * Picks the equipped loadout for a character out of imported artifacts by their
 * GOOD `location`. If multiple pieces claim the same slot, the highest-level
 * one wins (handles stale scans). Returns a slot→artifact map.
 */
export function equippedFromLocation(
  artifacts: Artifact[],
  location: string,
): Partial<Record<ArtifactSlot, Artifact>> {
  const equipped: Partial<Record<ArtifactSlot, Artifact>> = {};
  for (const a of artifacts) {
    if (a.location !== location) continue;
    const existing = equipped[a.slot];
    if (!existing || a.level > existing.level) equipped[a.slot] = a;
  }
  return equipped;
}
