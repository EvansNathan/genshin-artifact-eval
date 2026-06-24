import type { ArtifactSlot, MainStat, Rarity } from '../types/artifact';

/** Valid main stats per slot */
export const VALID_MAIN_STATS: Record<ArtifactSlot, MainStat[]> = {
  flower:  ['hp'],
  feather: ['atk'],
  sands:   ['hp%', 'atk%', 'def%', 'er', 'em'],
  goblet:  ['hp%', 'atk%', 'def%', 'em', 'pyro%', 'hydro%', 'cryo%', 'electro%', 'anemo%', 'geo%', 'dendro%', 'phys%'],
  circlet: ['hp%', 'atk%', 'def%', 'em', 'cr', 'cd', 'hb'],
};

export const MAIN_STAT_LABELS: Record<MainStat, string> = {
  hp:        'HP',
  atk:       'ATK',
  'hp%':     'HP%',
  'atk%':    'ATK%',
  'def%':    'DEF%',
  er:        'Energy Recharge',
  em:        'Elemental Mastery',
  'pyro%':   'Pyro DMG Bonus',
  'hydro%':  'Hydro DMG Bonus',
  'cryo%':   'Cryo DMG Bonus',
  'electro%':'Electro DMG Bonus',
  'anemo%':  'Anemo DMG Bonus',
  'geo%':    'Geo DMG Bonus',
  'dendro%': 'Dendro DMG Bonus',
  'phys%':   'Physical DMG Bonus',
  cr:        'CRIT Rate',
  cd:        'CRIT DMG',
  hb:        'Healing Bonus',
};

/** Maximum enhancement level per rarity. */
export const MAX_LEVEL_BY_RARITY: Record<Rarity, number> = {
  1: 4,
  2: 4,
  3: 12,
  4: 16,
  5: 20,
};

/**
 * Maximum substat upgrade rolls per rarity (upgrades occur every +4 levels).
 * A +20 5★ artifact gets 5 upgrades; each adds one roll to a random existing substat.
 */
export const MAX_UPGRADES_BY_RARITY: Record<Rarity, number> = {
  1: 1,
  2: 1,
  3: 3,
  4: 4,
  5: 5,
};

export const SLOT_LABELS: Record<ArtifactSlot, string> = {
  flower:  'Flower of Life',
  feather: 'Plume of Death',
  sands:   'Sands of Eon',
  goblet:  'Goblet of Eonothem',
  circlet: 'Circlet of Logos',
};
