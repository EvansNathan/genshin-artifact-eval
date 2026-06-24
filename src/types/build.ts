import type { Substat, MainStat } from './artifact';

/** Weight for each substat, 0.0 (useless) to 1.0 (best in slot). */
export type SubstatWeights = Partial<Record<Substat, number>>;

/** Preferred main stats for flexible slots, ordered by priority. */
export interface MainStatPreferences {
  sands: MainStat[];
  goblet: MainStat[];
  circlet: MainStat[];
}

export interface BuildProfile {
  id: string;
  name: string;
  /** If linked to a preset character, stores their key. Undefined for custom builds. */
  characterId?: string;
  isCustom: boolean;
  substatWeights: SubstatWeights;
  mainStatPreferences: MainStatPreferences;
  notes?: string;
}
