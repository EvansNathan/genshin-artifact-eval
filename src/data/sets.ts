/**
 * Artifact set keys (GOOD format, PascalCase) → display labels.
 * Used by the profile editor's set picker and the scanner's set filtering.
 * Covers current 4-piece sets; 2-piece-only domain sets aren't relevant to builds.
 */
export const ARTIFACT_SETS: Record<string, string> = {
  ADayCarvedFromRisingWinds:   'A Day Carved from Rising Winds',
  ArchaicPetra:                'Archaic Petra',
  AubadeOfMorningstarAndMoon:  'Aubade of Morningstar and Moon',
  BlizzardStrayer:             'Blizzard Strayer',
  BloodstainedChivalry:        'Bloodstained Chivalry',
  CrimsonWitchOfFlames:        'Crimson Witch of Flames',
  DeepwoodMemories:            'Deepwood Memories',
  DesertPavilionChronicle:     'Desert Pavilion Chronicle',
  EchoesOfAnOffering:          'Echoes of an Offering',
  EmblemOfSeveredFate:         'Emblem of Severed Fate',
  FlowerOfParadiseLost:        'Flower of Paradise Lost',
  FragmentOfHarmonicWhimsy:    'Fragment of Harmonic Whimsy',
  GildedDreams:                'Gilded Dreams',
  GladiatorsFinale:            "Gladiator's Finale",
  GoldenTroupe:                'Golden Troupe',
  HeartOfDepth:                'Heart of Depth',
  HuskOfOpulentDreams:         'Husk of Opulent Dreams',
  Instructor:                  'Instructor',
  Lavawalker:                  'Lavawalker',
  MaidenBeloved:               'Maiden Beloved',
  MarechausseeHunter:          'Marechaussee Hunter',
  NightOfTheSkysUnveiling:     "Night of the Sky's Unveiling",
  NighttimeWhispersInTheEchoingWoods: 'Nighttime Whispers in the Echoing Woods',
  NoblesseOblige:              'Noblesse Oblige',
  NymphsDream:                 "Nymph's Dream",
  ObsidianCodex:               'Obsidian Codex',
  OceanHuedClam:               'Ocean-Hued Clam',
  PaleFlame:                   'Pale Flame',
  RetracingBolide:             'Retracing Bolide',
  ScrollOfTheHeroOfCinderCity: 'Scroll of the Hero of Cinder City',
  ShimenawasReminiscence:      "Shimenawa's Reminiscence",
  SilkenMoonsSerenade:         "Silken Moon's Serenade",
  SongOfDaysPast:              'Song of Days Past',
  TenacityOfTheMillelith:      'Tenacity of the Millelith',
  ThunderingFury:              'Thundering Fury',
  Thundersoother:              'Thundersoother',
  UnfinishedReverie:           'Unfinished Reverie',
  VermillionHereafter:         'Vermillion Hereafter',
  ViridescentVenerer:          'Viridescent Venerer',
  WanderersTroupe:             "Wanderer's Troupe",
};

/** Returns a human label for a set key, falling back to a spaced-out form. */
export function setLabel(key: string): string {
  return ARTIFACT_SETS[key] ?? key.replace(/([A-Z])/g, ' $1').trim();
}

/** Sorted [key, label] pairs for dropdowns. */
export const ARTIFACT_SET_OPTIONS: ReadonlyArray<readonly [string, string]> =
  Object.entries(ARTIFACT_SETS).sort((a, b) => a[1].localeCompare(b[1]));
