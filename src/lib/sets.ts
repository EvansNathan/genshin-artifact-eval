import type { Artifact, ArtifactSlot } from '../types/artifact';
import type { SetRequirement } from '../types/build';

const SLOTS: ArtifactSlot[] = ['flower', 'feather', 'sands', 'goblet', 'circlet'];

/** The sets a build commits to (the ones that must be matched), ignoring the off-piece. */
export function requiredSets(req: SetRequirement | undefined): string[] {
  if (!req || req.mode === 'none') return [];
  if (req.mode === '4pc') return [req.set];
  return req.sets;
}

/**
 * Infers which slot is the "off-piece" from an equipped loadout: the slot whose
 * set isn't part of the build's required sets. Returns null when it can't be
 * determined unambiguously (no requirement, incomplete equip, or already all
 * on-set with no off-piece committed yet).
 *
 * For 2+2 builds the off-piece is the slot holding neither required set. For 4pc
 * it's the slot not holding the required set. If exactly one slot is off-set, that's
 * the off-piece; otherwise null (the floating off-piece isn't pinned down yet).
 */
export function inferOffPieceSlot(
  equipped: Partial<Record<ArtifactSlot, Artifact>>,
  req: SetRequirement | undefined,
): ArtifactSlot | null {
  const required = requiredSets(req);
  if (required.length === 0) return null;

  const offSlots = SLOTS.filter(slot => {
    const a = equipped[slot];
    if (!a) return false;            // empty slot — not evidence of an off-piece
    return !a.set || !required.includes(a.set);
  });

  return offSlots.length === 1 ? offSlots[0] : null;
}

export interface SetEligibility {
  /** Whether the candidate can contribute to this build at this slot. */
  eligible: boolean;
  /** True when it only qualifies by being (or replacing) the off-piece. */
  isOffPiece: boolean;
}

/**
 * Decides whether a candidate artifact is set-eligible for a given slot under a
 * build's set requirement, given the (possibly inferred) off-piece slot.
 *
 * Rules:
 *  - `none`: everything is eligible (no off-piece concept).
 *  - candidate's set is one of the required sets → eligible, on-set.
 *  - candidate is off-set BUT its slot is the off-piece slot → eligible as off-piece.
 *  - off-set in a committed slot → not eligible.
 *  - off-piece slot unknown (null): allow off-set pieces as *potential* off-pieces
 *    (flagged), since the floating off-piece could land in any slot.
 */
export function setEligibility(
  candidate: Artifact,
  slot: ArtifactSlot,
  req: SetRequirement | undefined,
  offPieceSlot: ArtifactSlot | null,
): SetEligibility {
  const required = requiredSets(req);
  if (required.length === 0) return { eligible: true, isOffPiece: false };

  const onSet = !!candidate.set && required.includes(candidate.set);
  if (onSet) return { eligible: true, isOffPiece: false };

  // Off-set candidate: only valid as the off-piece.
  if (offPieceSlot === null) {
    // Floating off-piece — allow but flag, the user decides where it lands.
    return { eligible: true, isOffPiece: true };
  }
  return { eligible: slot === offPieceSlot, isOffPiece: slot === offPieceSlot };
}
