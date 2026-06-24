import type { BuildProfile, SubstatTiers, SubstatWeights } from '../types/build';
import type { Substat } from '../types/artifact';

/**
 * Maps each substat tier to a 0–1 weight consumed by the scoring engine.
 * Ideal = best-in-slot, Good = useful secondary, Minor = marginal, absent = 0.
 */
export const TIER_WEIGHTS = {
  ideal: 1.0,
  good: 0.6,
  minor: 0.3,
} as const;

/**
 * Derives substatWeights from tiers. The tier lists are the authoritative,
 * user-facing model; scorer.ts only ever sees the resulting weights.
 * If a stat somehow appears in multiple tiers, the highest weight wins.
 */
export function tiersToWeights(tiers: SubstatTiers): SubstatWeights {
  const weights: SubstatWeights = {};
  const apply = (stats: Substat[], w: number) => {
    for (const s of stats) {
      if ((weights[s] ?? 0) < w) weights[s] = w;
    }
  };
  apply(tiers.minor, TIER_WEIGHTS.minor);
  apply(tiers.good, TIER_WEIGHTS.good);
  apply(tiers.ideal, TIER_WEIGHTS.ideal);
  return weights;
}

/** Builds a preset, deriving weights from tiers so the two never drift apart. */
function preset(
  p: Omit<BuildProfile, 'substatWeights' | 'isCustom'>,
): BuildProfile {
  return { ...p, isCustom: false, substatWeights: tiersToWeights(p.substatTiers) };
}

/**
 * Predefined build profiles for popular characters.
 * Substats are expressed as Ideal / Good / Minor tiers (the user-facing model).
 * Tiers also encode per-character caveats — e.g. Cryo characters get +15% CR
 * from resonance, so CRIT Rate sits in `good` rather than `ideal`.
 */
export const CHARACTER_PROFILES: BuildProfile[] = [
  preset({
    id: 'hutao',
    name: 'Hu Tao',
    characterId: 'hutao',
    substatTiers: {
      ideal: ['cr', 'cd'],
      good:  ['em', 'atk%'],
      minor: ['hp%'],
    },
    mainStatPreferences: {
      sands:   ['hp%', 'em'],
      goblet:  ['pyro%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'CrimsonWitchOfFlames' },
    notes: 'Vaporize / Sunfire Hu Tao. EM is valuable for vape. HP% sands for survivability.',
  }),
  preset({
    id: 'raiden',
    name: 'Raiden Shogun',
    characterId: 'raiden',
    substatTiers: {
      ideal: ['cr', 'cd', 'atk%'],
      good:  ['er'],
      minor: ['em'],
    },
    mainStatPreferences: {
      sands:   ['atk%', 'er'],
      goblet:  ['electro%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'EmblemOfSeveredFate' },
    notes: 'Standard DPS Raiden. ER% sands if not hitting burst threshold.',
  }),
  preset({
    id: 'nahida',
    name: 'Nahida',
    characterId: 'nahida',
    substatTiers: {
      ideal: ['em'],
      good:  ['cr', 'cd'],
      minor: ['atk%'],
    },
    mainStatPreferences: {
      sands:   ['em'],
      goblet:  ['dendro%', 'em'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'DeepwoodMemories' },
    notes: 'Spread / Quicken Nahida. EM is the primary scaling stat. Deepwood for the dendro RES shred (often run on a support instead).',
  }),
  preset({
    id: 'neuvillette',
    name: 'Neuvillette',
    characterId: 'neuvillette',
    substatTiers: {
      ideal: ['cr', 'cd', 'hp%'],
      good:  [],
      minor: ['em'],
    },
    mainStatPreferences: {
      sands:   ['hp%'],
      goblet:  ['hydro%', 'hp%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'MarechausseeHunter' },
    notes: 'HP% is his primary damage scaling stat. Marechaussee Hunter for CR; Golden Troupe / 2+2 are alternatives.',
  }),
  preset({
    id: 'furina',
    name: 'Furina',
    characterId: 'furina',
    substatTiers: {
      ideal: ['cr', 'cd', 'hp%'],
      good:  ['er'],
      minor: ['atk%'],
    },
    mainStatPreferences: {
      sands:   ['hp%'],
      goblet:  ['hp%', 'hydro%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'GoldenTroupe' },
    notes: 'HP% drives her Fanfare stacks. CR/CD for personal DPS. ER for burst uptime. Golden Troupe for on-field; Tenacity/Noblesse for pure support.',
  }),
  preset({
    id: 'zhongli',
    name: 'Zhongli',
    characterId: 'zhongli',
    substatTiers: {
      ideal: ['hp%'],
      good:  ['er'],
      minor: ['cr', 'cd'],
    },
    mainStatPreferences: {
      sands:   ['hp%'],
      goblet:  ['hp%', 'geo%'],
      circlet: ['hp%', 'cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'TenacityOfTheMillelith' },
    notes: 'Shield support Zhongli. Pure HP% stacking for shield strength. Tenacity for the team ATK buff.',
  }),
  preset({
    id: 'bennett',
    name: 'Bennett (Support)',
    characterId: 'bennett',
    substatTiers: {
      ideal: ['hp%', 'er'],
      good:  ['cr'],
      minor: ['cd'],
    },
    mainStatPreferences: {
      sands:   ['er', 'hp%'],
      goblet:  ['hp%'],
      circlet: ['hp%', 'cr'],
    },
    setRequirement: { mode: '4pc', set: 'NoblesseOblige' },
    notes: 'Buff/heal Bennett. HP% scales his burst heal and ATK buff. ER for uptime. Noblesse for the team ATK buff.',
  }),
  preset({
    id: 'xiangling',
    name: 'Xiangling',
    characterId: 'xiangling',
    substatTiers: {
      ideal: ['cr', 'cd', 'atk%'],
      good:  ['em', 'er'],
      minor: [],
    },
    mainStatPreferences: {
      sands:   ['er', 'atk%'],
      goblet:  ['pyro%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'EmblemOfSeveredFate' },
    notes: 'Vaporize / National Xiangling. ER sands often needed for burst uptime. Emblem converts ER into burst DMG.',
  }),
  preset({
    id: 'arlecchino',
    name: 'Arlecchino',
    characterId: 'arlecchino',
    substatTiers: {
      ideal: ['cr', 'cd', 'atk%'],
      good:  ['em'],
      minor: ['er'],
    },
    mainStatPreferences: {
      sands:   ['atk%'],
      goblet:  ['pyro%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'FragmentOfHarmonicWhimsy' },
    notes: 'Standard DPS Arlecchino. ATK% and crit stats are all that matter. Fragment of Harmonic Whimsy is BiS; Gladiator/Echoes are alternatives.',
  }),
  preset({
    id: 'yelan',
    name: 'Yelan',
    characterId: 'yelan',
    substatTiers: {
      ideal: ['cr', 'cd', 'hp%'],
      good:  ['er'],
      minor: [],
    },
    mainStatPreferences: {
      sands:   ['hp%', 'er'],
      goblet:  ['hydro%', 'hp%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'EmblemOfSeveredFate' },
    notes: 'HP% scales her burst damage. ER sands if burst uptime is an issue. Emblem for off-field burst DMG.',
  }),
  preset({
    id: 'nefer',
    name: 'Nefer',
    characterId: 'nefer',
    substatTiers: {
      ideal: ['cr', 'cd', 'em'],
      good:  ['er'],
      minor: [],
    },
    mainStatPreferences: {
      sands:   ['em'],
      goblet:  ['em'],
      circlet: ['cr', 'cd', 'em'],
    },
    setRequirement: { mode: '4pc', set: 'NightOfTheSkysUnveiling' },
    notes: 'Dendro Lunar-Bloom Nefer. EM sands + goblet, crit circlet. Priority: ER until requirement > CRIT > EM. Night of the Sky’s Unveiling is BiS.',
  }),
  preset({
    id: 'navia',
    name: 'Navia',
    characterId: 'navia',
    substatTiers: {
      ideal: ['cr', 'cd', 'atk%'],
      good:  ['er'],
      minor: [],
    },
    mainStatPreferences: {
      sands:   ['atk%', 'er'],
      goblet:  ['geo%'],
      circlet: ['cr', 'cd'],
    },
    setRequirement: { mode: '4pc', set: 'NighttimeWhispersInTheEchoingWoods' },
    notes: 'Geo Crystallize DPS Navia. ATK%/Geo/Crit. Priority: ER until requirement > CRIT > ATK%. Nighttime Whispers BiS; Marechaussee Hunter is a strong alt.',
  }),
  preset({
    id: 'kazuha',
    name: 'Kaedehara Kazuha',
    characterId: 'kazuha',
    substatTiers: { ideal: ['em'], good: ['er'], minor: ['cr', 'cd', 'atk%'] },
    mainStatPreferences: { sands: ['em', 'er'], goblet: ['em'], circlet: ['em'] },
    setRequirement: { mode: '4pc', set: 'ViridescentVenerer' },
    notes: 'Anemo support. 4VV for RES shred. Full EM. Priority: ER until requirement > EM >> ATK%/CRIT.',
  }),
  preset({
    id: 'ayaka',
    name: 'Kamisato Ayaka',
    characterId: 'ayaka',
    substatTiers: { ideal: ['cr', 'cd'], good: ['atk%'], minor: ['er'] },
    mainStatPreferences: { sands: ['atk%'], goblet: ['cryo%', 'atk%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'BlizzardStrayer' },
    notes: 'Cryo Freeze DPS. ATK%/Cryo/Crit. Priority: ER until requirement > CRIT > ATK%. Blizzard Strayer for Freeze; Marechaussee Hunter with Furina.',
  }),
  preset({
    id: 'keqing',
    name: 'Keqing',
    characterId: 'keqing',
    substatTiers: { ideal: ['cr', 'cd'], good: ['atk%', 'em'], minor: [] },
    mainStatPreferences: { sands: ['atk%', 'em'], goblet: ['electro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'ThunderingFury' },
    notes: 'Electro on-field DPS. ATK%/Electro/Crit. CRIT > ATK% = EM. Thundering Fury for Aggravate; minimal ER needs.',
  }),
  preset({
    id: 'fischl',
    name: 'Fischl',
    characterId: 'fischl',
    substatTiers: { ideal: ['cr', 'cd'], good: ['atk%'], minor: ['er', 'em'] },
    mainStatPreferences: { sands: ['atk%'], goblet: ['electro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'GoldenTroupe' },
    notes: 'Electro off-field DPS. ATK%/Electro/Crit. Priority: ER until requirement > CRIT > ATK%. Golden Troupe BiS.',
  }),
  preset({
    id: 'xingqiu',
    name: 'Xingqiu',
    characterId: 'xingqiu',
    substatTiers: { ideal: ['cr', 'cd'], good: ['er', 'atk%'], minor: [] },
    mainStatPreferences: { sands: ['er', 'atk%'], goblet: ['hydro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'EmblemOfSeveredFate' },
    notes: 'Hydro off-field DPS/enabler. ER/Hydro/Crit. Priority: ER until requirement > CRIT > ATK%. Emblem BiS.',
  }),
  preset({
    id: 'yoimiya',
    name: 'Yoimiya',
    characterId: 'yoimiya',
    substatTiers: { ideal: ['cr', 'cd'], good: ['atk%', 'em'], minor: ['er'] },
    mainStatPreferences: { sands: ['atk%', 'em'], goblet: ['pyro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'ShimenawasReminiscence' },
    notes: 'Pyro Normal-Attack DPS. ATK%/Pyro/Crit. CRIT > ATK% ≥ EM > ER. Shimenawa most consistent.',
  }),
  preset({
    id: 'sucrose',
    name: 'Sucrose',
    characterId: 'sucrose',
    substatTiers: { ideal: ['em'], good: ['er'], minor: ['cr'] },
    mainStatPreferences: { sands: ['em'], goblet: ['em'], circlet: ['em'] },
    setRequirement: { mode: '4pc', set: 'ViridescentVenerer' },
    notes: 'Anemo support. Full EM (buffs team via A4). 4VV. Priority: EM > ER > CRIT (Favonius).',
  }),
  preset({
    id: 'beidou',
    name: 'Beidou',
    characterId: 'beidou',
    substatTiers: { ideal: ['cr', 'cd'], good: ['er', 'atk%'], minor: ['em'] },
    mainStatPreferences: { sands: ['atk%', 'er'], goblet: ['electro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'EmblemOfSeveredFate' },
    notes: 'Electro off-field DPS. ATK%/Electro/Crit. Priority: ER until requirement > CRIT > ATK% > EM. Emblem BiS.',
  }),
  preset({
    id: 'kuki',
    name: 'Kuki Shinobu',
    characterId: 'kuki',
    substatTiers: { ideal: ['em'], good: ['er'], minor: [] },
    mainStatPreferences: { sands: ['em'], goblet: ['em'], circlet: ['em'] },
    setRequirement: { mode: '4pc', set: 'FlowerOfParadiseLost' },
    notes: 'Electro Hyperbloom trigger. Full EM (target ~1000). Flower of Paradise Lost BiS. ER only as needed.',
  }),
  preset({
    id: 'chiori',
    name: 'Chiori',
    characterId: 'chiori',
    substatTiers: { ideal: ['cr', 'cd', 'def%'], good: ['atk%'], minor: ['er'] },
    mainStatPreferences: { sands: ['def%'], goblet: ['geo%', 'def%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'GoldenTroupe' },
    notes: 'Geo off-field DPS. Scales off DEF. DEF%/Geo/Crit. Priority: CRIT > DEF% > ATK% > ER. Golden Troupe BiS.',
  }),
  preset({
    id: 'chevreuse',
    name: 'Chevreuse',
    characterId: 'chevreuse',
    substatTiers: { ideal: ['hp%', 'er'], good: ['cr'], minor: ['cd'] },
    mainStatPreferences: { sands: ['hp%', 'er'], goblet: ['hp%'], circlet: ['hp%', 'hb'] },
    setRequirement: { mode: '4pc', set: 'NoblesseOblige' },
    notes: 'Pyro support/healer. HP-scaling. Priority: ER until requirement > HP% (to 40k HP) > flat HP > CRIT. Noblesse for ATK buff.',
  }),
  preset({
    id: 'charlotte',
    name: 'Charlotte',
    characterId: 'charlotte',
    substatTiers: { ideal: ['er', 'atk%'], good: ['cr'], minor: ['cd'] },
    mainStatPreferences: { sands: ['er', 'atk%'], goblet: ['atk%', 'cryo%'], circlet: ['hb', 'cr'] },
    setRequirement: { mode: '4pc', set: 'NoblesseOblige' },
    notes: 'Cryo healer/support. Priority: ER until requirement ≥ ATK% > CRIT (Favonius) > CD. Noblesse for ATK buff.',
  }),
  preset({
    id: 'tighnari',
    name: 'Tighnari',
    characterId: 'tighnari',
    substatTiers: { ideal: ['cr', 'cd'], good: ['em', 'atk%'], minor: ['er'] },
    mainStatPreferences: { sands: ['atk%', 'em'], goblet: ['dendro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'WanderersTroupe' },
    notes: 'Dendro Spread DPS. ATK%/Dendro/Crit. Priority: ER until requirement > CRIT > EM = ATK%. Wanderer’s Troupe BiS.',
  }),
  preset({
    id: 'xianyun',
    name: 'Xianyun',
    characterId: 'xianyun',
    substatTiers: { ideal: ['atk%', 'er'], good: [], minor: ['em', 'cr', 'cd'] },
    mainStatPreferences: { sands: ['er', 'atk%'], goblet: ['atk%'], circlet: ['atk%'] },
    setRequirement: { mode: '4pc', set: 'ViridescentVenerer' },
    notes: 'Anemo plunge support/healer. ATK-scaling buff (caps ~4500 ATK). Priority: ER until requirement > ATK% > flat ATK. 4VV or Ocean-Hued Clam.',
  }),
  preset({
    id: 'dehya',
    name: 'Dehya',
    characterId: 'dehya',
    substatTiers: { ideal: ['cr', 'cd'], good: ['em', 'hp%'], minor: ['er', 'atk%'] },
    mainStatPreferences: { sands: ['em', 'hp%'], goblet: ['pyro%', 'em', 'hp%'], circlet: ['cr', 'em'] },
    setRequirement: { mode: '4pc', set: 'TenacityOfTheMillelith' },
    notes: 'Pyro support/Burgeon. Tenacity for ATK buff (support); Marechaussee with Furina (DPS). Priority: CRIT (Favonius) > EM > HP%.',
  }),
  preset({
    id: 'layla',
    name: 'Layla',
    characterId: 'layla',
    substatTiers: { ideal: ['hp%'], good: ['er', 'cr', 'cd'], minor: [] },
    mainStatPreferences: { sands: ['hp%', 'er'], goblet: ['hp%', 'cryo%'], circlet: ['hp%', 'cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'TenacityOfTheMillelith' },
    notes: 'Cryo shielder/off-field. HP-scaling shield & damage. Priority: ER until requirement > HP% ≥ CRIT. Tenacity BiS.',
  }),
  preset({
    id: 'lynette',
    name: 'Lynette',
    characterId: 'lynette',
    substatTiers: { ideal: ['cr', 'cd'], good: ['er', 'atk%'], minor: ['em'] },
    mainStatPreferences: { sands: ['er', 'atk%'], goblet: ['anemo%', 'atk%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'ViridescentVenerer' },
    notes: 'Anemo support/off-field. Priority: ER until requirement > CRIT > ATK%. 4VV for RES shred.',
  }),
  preset({
    id: 'ningguang',
    name: 'Ningguang',
    characterId: 'ningguang',
    substatTiers: { ideal: ['cr', 'cd'], good: ['atk%'], minor: ['er'] },
    mainStatPreferences: { sands: ['atk%'], goblet: ['geo%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'NighttimeWhispersInTheEchoingWoods' },
    notes: 'Geo on-field DPS. ATK%/Geo/Crit. Priority: ER until requirement > CRIT > ATK%. Nighttime Whispers (shielded) BiS.',
  }),
  preset({
    id: 'rosaria',
    name: 'Rosaria',
    characterId: 'rosaria',
    substatTiers: { ideal: ['cr', 'cd'], good: ['er', 'atk%'], minor: ['em'] },
    mainStatPreferences: { sands: ['er', 'atk%'], goblet: ['cryo%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'BlizzardStrayer' },
    notes: 'Cryo DPS/support (A4 shares CR). Priority: ER until requirement > CRIT > EM > ATK%. Blizzard Strayer (Freeze) / Gilded Dreams (Melt).',
  }),
  preset({
    id: 'thoma',
    name: 'Thoma',
    characterId: 'thoma',
    substatTiers: { ideal: ['hp%', 'er'], good: ['em'], minor: ['cr'] },
    mainStatPreferences: { sands: ['er', 'hp%', 'em'], goblet: ['hp%', 'em'], circlet: ['hp%', 'em', 'cr'] },
    setRequirement: { mode: '4pc', set: 'NoblesseOblige' },
    notes: 'Pyro shielder/Burgeon. HP-scaling shield. Shield build: Noblesse, HP%/HP%/HP%. Burgeon build: Flower of Paradise Lost, EM. Priority: ER > HP% (or EM for Burgeon).',
  }),
  preset({
    id: 'barbara',
    name: 'Barbara',
    characterId: 'barbara',
    substatTiers: { ideal: ['hp%'], good: ['er'], minor: ['em'] },
    mainStatPreferences: { sands: ['hp%'], goblet: ['hp%'], circlet: ['hb', 'hp%'] },
    setRequirement: { mode: '4pc', set: 'OceanHuedClam' },
    notes: 'Hydro healer. HP-scaling healing. HP%/HP%/Healing Bonus. Priority: HP% > flat HP. Ocean-Hued Clam BiS.',
  }),
  preset({
    id: 'yunjin',
    name: 'Yun Jin',
    characterId: 'yunjin',
    substatTiers: { ideal: ['def%', 'er'], good: ['cr'], minor: [] },
    mainStatPreferences: { sands: ['def%', 'er'], goblet: ['def%'], circlet: ['def%', 'cr'] },
    setRequirement: { mode: '4pc', set: 'HuskOfOpulentDreams' },
    notes: 'Geo support. DEF-scaling burst buff. DEF%/DEF%/DEF%. Priority: ER = DEF% = CRIT (Favonius) > flat DEF. High ER needs. Husk BiS.',
  }),
  preset({
    id: 'mualani',
    name: 'Mualani',
    characterId: 'mualani',
    substatTiers: { ideal: ['cr', 'cd', 'hp%'], good: ['em'], minor: [] },
    mainStatPreferences: { sands: ['hp%', 'em'], goblet: ['hydro%', 'hp%'], circlet: ['cd', 'hp%'] },
    setRequirement: { mode: '4pc', set: 'ObsidianCodex' },
    notes: 'Hydro on-field DPS. HP-scaling. HP%/Hydro/CritDMG. Priority: CRIT > HP% > EM (Vaporize). Obsidian Codex BiS.',
  }),
  preset({
    id: 'kachina',
    name: 'Kachina',
    characterId: 'kachina',
    substatTiers: { ideal: ['def%', 'cr', 'cd'], good: ['er'], minor: [] },
    mainStatPreferences: { sands: ['def%'], goblet: ['geo%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'ScrollOfTheHeroOfCinderCity' },
    notes: 'Geo off-field support. DEF-scaling. DEF%/Geo/Crit. Priority: ER until requirement > DEF% = CRIT. Scroll of Cinder City BiS.',
  }),
  preset({
    id: 'citlali',
    name: 'Citlali',
    characterId: 'citlali',
    substatTiers: { ideal: ['em'], good: ['er', 'cr', 'cd'], minor: [] },
    mainStatPreferences: { sands: ['em'], goblet: ['cryo%', 'em'], circlet: ['cr', 'cd', 'em'] },
    setRequirement: { mode: '4pc', set: 'ScrollOfTheHeroOfCinderCity' },
    notes: 'Cryo shielder/support. EM-scaling (no cap). Priority: EM > ER > CRIT. Scroll of Cinder City BiS; Tenacity for shield/ATK.',
  }),
  preset({
    id: 'lauma',
    name: 'Lauma',
    characterId: 'lauma',
    substatTiers: { ideal: ['em'], good: ['er'], minor: ['cr', 'cd'] },
    mainStatPreferences: { sands: ['em', 'er'], goblet: ['em'], circlet: ['em'] },
    setRequirement: { mode: '4pc', set: 'SilkenMoonsSerenade' },
    notes: 'Dendro support/reaction enabler. Full EM. Priority: ER (~180%) > EM > CRIT. Silken Moon’s Serenade BiS; Deepwood for RES shred.',
  }),
  preset({
    id: 'flins',
    name: 'Flins',
    characterId: 'flins',
    substatTiers: { ideal: ['cr', 'cd', 'atk%'], good: ['er'], minor: ['em'] },
    mainStatPreferences: { sands: ['atk%', 'er'], goblet: ['atk%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'NightOfTheSkysUnveiling' },
    notes: 'Electro Lunar-Charged DPS. ATK% goblet (NOT Electro% — Lunar dmg ignores DMG%). Target ~2500 ATK, 130–140% ER. Priority: ER > CRIT > ATK% > EM. Night of the Sky’s Unveiling BiS.',
  }),
  preset({
    id: 'ineffa',
    name: 'Ineffa',
    characterId: 'ineffa',
    substatTiers: { ideal: ['cr', 'cd'], good: ['atk%', 'em'], minor: ['er'] },
    mainStatPreferences: { sands: ['atk%'], goblet: ['atk%', 'em'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'AubadeOfMorningstarAndMoon' },
    notes: 'Lunar-Charged support/DPS. ATK-scaling (stack ATK% to ~2000 ATK), then EM is a real secondary. Goblet: ATK% or EM (NOT DMG% — Lunar ignores it). Priority: CRIT > ATK% > EM > ER. Aubade (Ascendant) / Gilded Dreams (Nascent).',
  }),
  preset({
    id: 'columbina',
    name: 'Columbina',
    characterId: 'columbina',
    substatTiers: { ideal: ['cr', 'cd', 'hp%'], good: ['er'], minor: [] },
    mainStatPreferences: { sands: ['hp%', 'er'], goblet: ['hp%', 'hydro%'], circlet: ['cr', 'cd', 'hp%'] },
    setRequirement: { mode: '4pc', set: 'SilkenMoonsSerenade' },
    notes: 'Lunar-Bloom support. HP-scaling (caps ~35k HP). Priority: CRIT/ER/HP%, ~160–180% ER. Silken Moon’s Serenade BiS; Deepwood for RES shred.',
  }),
  preset({
    id: 'aino',
    name: 'Aino',
    characterId: 'aino',
    substatTiers: { ideal: ['em'], good: ['er'], minor: ['cr', 'cd'] },
    mainStatPreferences: { sands: ['em', 'er'], goblet: ['em'], circlet: ['em'] },
    setRequirement: { mode: '4pc', set: 'SilkenMoonsSerenade' },
    notes: 'EM-scaling support/reaction enabler. Full EM. Priority: EM > ER (~150–200%) > CRIT. Silken Moon’s Serenade BiS; Noblesse / Aubade alts.',
  }),
  preset({
    id: 'ororon',
    name: 'Ororon',
    characterId: 'ororon',
    substatTiers: { ideal: ['cr', 'cd', 'atk%'], good: ['er'], minor: ['em'] },
    mainStatPreferences: { sands: ['atk%', 'er'], goblet: ['electro%'], circlet: ['cr', 'cd'] },
    setRequirement: { mode: '4pc', set: 'ScrollOfTheHeroOfCinderCity' },
    notes: 'Electro off-field sub-DPS. ATK-scaling. ATK%/Electro/Crit. Priority: CRIT > ATK% > ER (~125–150%) > EM. Scroll of Cinder City BiS; Noblesse alt.',
  }),
];

export const CHARACTER_MAP: Record<string, BuildProfile> = Object.fromEntries(
  CHARACTER_PROFILES.map(p => [p.id, p])
);

/**
 * Maps a preset's characterId to the GOOD `location` key used in scan exports.
 * GOOD uses PascalCase with no spaces ("RaidenShogun", "HuTao"). Most are just
 * the id with capitalization, but a few differ, so list them explicitly.
 */
export const GOOD_LOCATION_BY_ID: Record<string, string> = {
  hutao:       'HuTao',
  raiden:      'RaidenShogun',
  nahida:      'Nahida',
  neuvillette: 'Neuvillette',
  furina:      'Furina',
  zhongli:     'Zhongli',
  bennett:     'Bennett',
  xiangling:   'Xiangling',
  arlecchino:  'Arlecchino',
  yelan:       'Yelan',
  nefer:       'Nefer',
  navia:       'Navia',
  kazuha:      'KaedeharaKazuha',
  ayaka:       'KamisatoAyaka',
  keqing:      'Keqing',
  fischl:      'Fischl',
  xingqiu:     'Xingqiu',
  yoimiya:     'Yoimiya',
  sucrose:     'Sucrose',
  beidou:      'Beidou',
  kuki:        'KukiShinobu',
  chiori:      'Chiori',
  chevreuse:   'Chevreuse',
  charlotte:   'Charlotte',
  tighnari:    'Tighnari',
  xianyun:     'Xianyun',
  dehya:       'Dehya',
  layla:       'Layla',
  lynette:     'Lynette',
  ningguang:   'Ningguang',
  rosaria:     'Rosaria',
  thoma:       'Thoma',
  barbara:     'Barbara',
  yunjin:      'YunJin',
  mualani:     'Mualani',
  kachina:     'Kachina',
  citlali:     'Citlali',
  lauma:       'Lauma',
  flins:       'Flins',
  ineffa:      'Ineffa',
  columbina:   'Columbina',
  ororon:      'Ororon',
  aino:        'Aino',
};
