import type { BuildProfile } from '../types/build';

/**
 * Predefined build profiles for popular characters.
 * Weights are on a 0.0–1.0 scale where 1.0 = best-in-slot substat.
 * These represent the most common/meta build for each character.
 */
export const CHARACTER_PROFILES: BuildProfile[] = [
  {
    id: 'hutao',
    name: 'Hu Tao',
    characterId: 'hutao',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'atk%': 0.5, em: 0.75, 'hp%': 0.4 },
    mainStatPreferences: {
      sands:   ['hp%', 'em'],
      goblet:  ['pyro%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'Vaporize / Sunfire Hu Tao. EM is valuable for vape. HP% sands for survivability.',
  },
  {
    id: 'raiden',
    name: 'Raiden Shogun',
    characterId: 'raiden',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'atk%': 0.8, er: 0.6, em: 0.2 },
    mainStatPreferences: {
      sands:   ['atk%', 'er'],
      goblet:  ['electro%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'Standard DPS Raiden. ER% sands if not hitting burst threshold.',
  },
  {
    id: 'nahida',
    name: 'Nahida',
    characterId: 'nahida',
    isCustom: false,
    substatWeights: { em: 1.0, cr: 0.8, cd: 0.8, 'atk%': 0.3 },
    mainStatPreferences: {
      sands:   ['em'],
      goblet:  ['dendro%', 'em'],
      circlet: ['cr', 'cd'],
    },
    notes: 'Spread / Quicken Nahida. EM is the primary scaling stat.',
  },
  {
    id: 'neuvillette',
    name: 'Neuvillette',
    characterId: 'neuvillette',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'hp%': 0.9, em: 0.3 },
    mainStatPreferences: {
      sands:   ['hp%'],
      goblet:  ['hydro%', 'hp%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'HP% is his primary damage scaling stat.',
  },
  {
    id: 'furina',
    name: 'Furina',
    characterId: 'furina',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'hp%': 0.9, 'atk%': 0.2 },
    mainStatPreferences: {
      sands:   ['hp%'],
      goblet:  ['hp%', 'hydro%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'HP% drives her Fanfare stacks. CR/CD for personal DPS.',
  },
  {
    id: 'zhongli',
    name: 'Zhongli',
    characterId: 'zhongli',
    isCustom: false,
    substatWeights: { 'hp%': 1.0, cr: 0.3, cd: 0.3, 'atk%': 0.1 },
    mainStatPreferences: {
      sands:   ['hp%'],
      goblet:  ['hp%', 'geo%'],
      circlet: ['hp%', 'cr', 'cd'],
    },
    notes: 'Shield support Zhongli. Pure HP% stacking for shield strength.',
  },
  {
    id: 'bennett',
    name: 'Bennett (Support)',
    characterId: 'bennett',
    isCustom: false,
    substatWeights: { 'hp%': 1.0, er: 0.8, cr: 0.4, cd: 0.2 },
    mainStatPreferences: {
      sands:   ['er', 'hp%'],
      goblet:  ['hp%'],
      circlet: ['hp%', 'cr'],
    },
    notes: 'Buff/heal Bennett. HP% scales his burst heal and ATK buff.',
  },
  {
    id: 'xiangling',
    name: 'Xiangling',
    characterId: 'xiangling',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'atk%': 0.8, em: 0.5, er: 0.6 },
    mainStatPreferences: {
      sands:   ['er', 'atk%'],
      goblet:  ['pyro%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'Vaporize / National Xiangling. ER sands often needed for burst uptime.',
  },
  {
    id: 'arlecchino',
    name: 'Arlecchino',
    characterId: 'arlecchino',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'atk%': 0.9, em: 0.3, er: 0.1 },
    mainStatPreferences: {
      sands:   ['atk%'],
      goblet:  ['pyro%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'Standard DPS Arlecchino. ATK% and crit stats are all that matter.',
  },
  {
    id: 'yelan',
    name: 'Yelan',
    characterId: 'yelan',
    isCustom: false,
    substatWeights: { cr: 1.0, cd: 1.0, 'hp%': 0.9, er: 0.5 },
    mainStatPreferences: {
      sands:   ['hp%', 'er'],
      goblet:  ['hydro%', 'hp%'],
      circlet: ['cr', 'cd'],
    },
    notes: 'HP% scales her burst damage. ER sands if burst uptime is an issue.',
  },
];

export const CHARACTER_MAP: Record<string, BuildProfile> = Object.fromEntries(
  CHARACTER_PROFILES.map(p => [p.id, p])
);
