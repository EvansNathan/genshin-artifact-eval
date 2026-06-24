import type { Rarity, Substat } from '../types/artifact';

/**
 * Exact roll tier values per rarity and substat, ordered low → high.
 * 1★ has 2 tiers, 2★ has 3, 3–5★ have 4.
 * A substat's displayed value must equal the sum of N of these tiers
 * (N = number of rolls into that substat).
 *
 * Source: Genshin Impact community wiki (verified against in-game data).
 */
export const SUBSTAT_ROLL_TIERS: Record<Rarity, Record<Substat, readonly number[]>> = {
  1: {
    hp:     [23.90, 29.88],
    'hp%':  [1.17, 1.46],
    atk:    [1.56, 1.95],
    'atk%': [1.17, 1.46],
    def:    [1.85, 2.31],
    'def%': [1.46, 1.82],
    er:     [1.30, 1.62],
    em:     [4.66, 5.83],
    cr:     [0.78, 0.97],
    cd:     [1.55, 1.94],
  },
  2: {
    hp:     [50.19, 60.95, 71.70],
    'hp%':  [1.63, 1.98, 2.33],
    atk:    [3.27, 3.97, 4.67],
    'atk%': [1.63, 1.98, 2.33],
    def:    [3.89, 4.72, 5.56],
    'def%': [2.04, 2.48, 2.91],
    er:     [1.81, 2.20, 2.59],
    em:     [6.53, 7.93, 9.33],
    cr:     [1.09, 1.32, 1.55],
    cd:     [2.18, 2.64, 3.11],
  },
  3: {
    hp:     [100.38, 114.72, 129.06, 143.40],
    'hp%':  [2.45, 2.80, 3.15, 3.50],
    atk:    [6.54, 7.47, 8.40, 9.34],
    'atk%': [2.45, 2.80, 3.15, 3.50],
    def:    [7.78, 8.89, 10.00, 11.11],
    'def%': [3.06, 3.50, 3.93, 4.37],
    er:     [2.72, 3.11, 3.50, 3.89],
    em:     [9.79, 11.19, 12.59, 13.99],
    cr:     [1.63, 1.86, 2.10, 2.33],
    cd:     [3.26, 3.73, 4.20, 4.66],
  },
  4: {
    hp:     [167.30, 191.20, 215.10, 239.00],
    'hp%':  [3.26, 3.73, 4.20, 4.66],
    atk:    [10.89, 12.45, 14.00, 15.56],
    'atk%': [3.26, 3.73, 4.20, 4.66],
    def:    [12.96, 14.82, 16.67, 18.52],
    'def%': [4.08, 4.66, 5.25, 5.83],
    er:     [3.63, 4.14, 4.66, 5.18],
    em:     [13.06, 14.92, 16.79, 18.65],
    cr:     [2.18, 2.49, 2.80, 3.11],
    cd:     [4.35, 4.97, 5.60, 6.22],
  },
  5: {
    hp:     [209.13, 239.00, 268.88, 298.75],
    'hp%':  [4.08, 4.66, 5.25, 5.83],
    atk:    [13.62, 15.56, 17.51, 19.45],
    'atk%': [4.08, 4.66, 5.25, 5.83],
    def:    [16.20, 18.52, 20.83, 23.15],
    'def%': [5.10, 5.83, 6.56, 7.29],
    er:     [4.53, 5.18, 5.83, 6.48],
    em:     [16.32, 18.65, 20.98, 23.31],
    cr:     [2.72, 3.11, 3.50, 3.89],
    cd:     [5.44, 6.22, 6.99, 7.77],
  },
};

/** Highest roll value per substat per rarity (last tier). Derived from SUBSTAT_ROLL_TIERS. */
export const MAX_ROLL_VALUES: Record<Rarity, Record<Substat, number>> = (() => {
  const result = {} as Record<Rarity, Record<Substat, number>>;
  for (const [r, substats] of Object.entries(SUBSTAT_ROLL_TIERS)) {
    const rarity = Number(r) as Rarity;
    result[rarity] = {} as Record<Substat, number>;
    for (const [stat, tiers] of Object.entries(substats)) {
      result[rarity][stat as Substat] = tiers[tiers.length - 1];
    }
  }
  return result;
})();

/**
 * Number of decimal places the game displays for each substat.
 * Flat stats and EM show 0 decimals; percent stats show 1 decimal.
 */
export const DISPLAY_DECIMALS: Record<Substat, number> = {
  hp:     0,
  'hp%':  1,
  atk:    0,
  'atk%': 1,
  def:    0,
  'def%': 1,
  er:     1,
  em:     0,
  cr:     1,
  cd:     1,
};

/** Display labels for substats */
export const SUBSTAT_LABELS: Record<Substat, string> = {
  hp:     'HP',
  'hp%':  'HP%',
  atk:    'ATK',
  'atk%': 'ATK%',
  def:    'DEF',
  'def%': 'DEF%',
  er:     'Energy Recharge',
  em:     'Elemental Mastery',
  cr:     'CRIT Rate',
  cd:     'CRIT DMG',
};

/** Whether a stat value should be displayed as a percentage */
export const IS_PERCENT: Record<Substat, boolean> = {
  hp:     false,
  'hp%':  true,
  atk:    false,
  'atk%': true,
  def:    false,
  'def%': true,
  er:     true,
  em:     false,
  cr:     true,
  cd:     true,
};
