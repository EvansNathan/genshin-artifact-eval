export type Rarity = 1 | 2 | 3 | 4 | 5;

export type ArtifactSlot = 'flower' | 'feather' | 'sands' | 'goblet' | 'circlet';

export type Substat =
  | 'hp' | 'hp%'
  | 'atk' | 'atk%'
  | 'def' | 'def%'
  | 'er' | 'em'
  | 'cr' | 'cd';

export type MainStat =
  // Flower (fixed)
  | 'hp'
  // Feather (fixed)
  | 'atk'
  // Sands
  | 'hp%' | 'atk%' | 'def%' | 'er' | 'em'
  // Goblet (above + elemental)
  | 'pyro%' | 'hydro%' | 'cryo%' | 'electro%' | 'anemo%' | 'geo%' | 'dendro%' | 'phys%'
  // Circlet (above shared + crit/heal)
  | 'cr' | 'cd' | 'hb';

export interface SubstatEntry {
  stat: Substat;
  value: number; // numeric value as displayed in-game (e.g. 3.5 for 3.5% crit rate)
}

export interface Artifact {
  id: string;
  slot: ArtifactSlot;
  rarity: Rarity;
  level: number; // 0–20 for 5-star
  mainStat: MainStat;
  substats: SubstatEntry[]; // 3 or 4 entries at +0; always 4 once leveled past +4
  /**
   * True if this artifact started with 3 substats. The 4th substat is visible
   * at +0 in the new preview system but its upgrade slot is consumed at +4.
   * A 3-liner has one fewer strengthening upgrade than a 4-liner (8 total rolls
   * at +20 vs 9).
   */
  is3Line: boolean;
  /** Artifact set name (e.g. from GOOD import). Optional — not set for manually entered artifacts. */
  set?: string;
  /**
   * Character this artifact is equipped to, as a GOOD `location` key (e.g. "HuTao").
   * Empty string or undefined means unequipped. Used to auto-detect a character's
   * equipped loadout for the upgrade scanner.
   */
  location?: string;
}
