import type { Substat, MainStat } from './artifact';

/** Weight for each substat, 0.0 (useless) to 1.0 (best in slot). */
export type SubstatWeights = Partial<Record<Substat, number>>;

/**
 * Substats sorted into priority tiers. This is the user-facing model — more
 * intuitive than raw 0–1 weights and how players actually think about a build.
 * Tiers map to weights via TIER_WEIGHTS (see data/characters.ts -> tiersToWeights).
 *
 * The tier system also captures per-character caveats: e.g. a Cryo character
 * gets +15% CR from resonance, so CRIT Rate lives in `good` rather than `ideal`.
 */
export interface SubstatTiers {
  /** Best-in-slot substats — the build's core scaling. */
  ideal: Substat[];
  /** Useful substats — meaningful but secondary. */
  good: Substat[];
  /** Marginal substats — slightly better than dead. */
  minor: Substat[];
}

/** Preferred main stats for flexible slots, ordered by priority. */
export interface MainStatPreferences {
  sands: MainStat[];
  goblet: MainStat[];
  circlet: MainStat[];
}

/**
 * The set the build is going for. In Genshin a "4pc" build is really 4 matching
 * pieces + 1 free "off-piece" slot; a "2+2" build is 2 of each of two sets + 1
 * off-piece. `none` means no set requirement (rainbow / stat-stick supports).
 * Set keys are GOOD-format (e.g. "CrimsonWitchOfFlames").
 */
export type SetRequirement =
  | { mode: 'none' }
  | { mode: '4pc'; set: string }
  | { mode: '2pc2pc'; sets: [string, string] };

export interface BuildProfile {
  id: string;
  name: string;
  /** If linked to a preset character, stores their key. Undefined for custom builds. */
  characterId?: string;
  isCustom: boolean;
  /**
   * User-facing substat priorities. Authoritative source for substatWeights.
   */
  substatTiers: SubstatTiers;
  /**
   * Derived from substatTiers via tiersToWeights(). Kept on the profile so the
   * scoring engine (scorer.ts) can consume it without knowing about tiers.
   */
  substatWeights: SubstatWeights;
  mainStatPreferences: MainStatPreferences;
  /**
   * The build's set goal, used by the upgrade scanner for set filtering and
   * off-piece detection. Optional for back-compat; absent is treated as `none`.
   */
  setRequirement?: SetRequirement;
  /**
   * GOOD `location` key of the character this build is for (e.g. "Nefer").
   * Used by the scanner to auto-detect the equipped loadout. Remembered across
   * sessions once picked. Independent of characterId (which links to a preset).
   */
  equippedLocation?: string;
  notes?: string;
}
