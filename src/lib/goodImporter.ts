import type { Artifact, ArtifactSlot, MainStat, Rarity, Substat, SubstatEntry } from '../types/artifact';

// Maps GOOD stat keys → our internal stat keys
const STAT_MAP: Record<string, string> = {
  hp:                  'hp',
  hp_:                 'hp%',
  atk:                 'atk',
  atk_:                'atk%',
  def:                 'def',
  def_:                'def%',
  eleMas:              'em',
  enerRech_:           'er',
  critRate_:           'cr',
  critDMG_:            'cd',
  heal_:               'hb',
  pyro_dmgBonus_:      'pyro%',
  hydro_dmgBonus_:     'hydro%',
  cryo_dmgBonus_:      'cryo%',
  electro_dmgBonus_:   'electro%',
  anemo_dmgBonus_:     'anemo%',
  geo_dmgBonus_:       'geo%',
  dendro_dmgBonus_:    'dendro%',
  physical_dmgBonus_:  'phys%',
  // Alternate short-form keys found in some GOOD exports
  pyro_dmg_:           'pyro%',
  hydro_dmg_:          'hydro%',
  cryo_dmg_:           'cryo%',
  electro_dmg_:        'electro%',
  anemo_dmg_:          'anemo%',
  geo_dmg_:            'geo%',
  dendro_dmg_:         'dendro%',
  physical_dmg_:       'phys%',
};

const VALID_SUBSTATS = new Set<string>(['hp', 'hp%', 'atk', 'atk%', 'def', 'def%', 'em', 'er', 'cr', 'cd']);

const SLOT_MAP: Record<string, ArtifactSlot> = {
  flower:  'flower',
  plume:   'feather',
  sands:   'sands',
  goblet:  'goblet',
  circlet: 'circlet',
};

interface GOODArtifact {
  setKey?: unknown;
  slotKey?: unknown;
  level?: unknown;
  rarity?: unknown;
  mainStatKey?: unknown;
  substats?: unknown;
  location?: unknown;
  [key: string]: unknown;
}

export interface ImportResult {
  artifacts: Artifact[];
  /** Non-fatal warnings (unknown substats, etc.) */
  warnings: string[];
  /** Fatal per-artifact errors that caused skips */
  skipped: number;
}

let idCounter = 0;

export function parseGOOD(raw: unknown): ImportResult {
  const warnings: string[] = [];
  let skipped = 0;

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { artifacts: [], warnings: ['File is not a valid JSON object.'], skipped: 0 };
  }

  const data = raw as Record<string, unknown>;

  if (!Array.isArray(data.artifacts)) {
    return { artifacts: [], warnings: ['No "artifacts" array found. Make sure this is a GOOD-format export.'], skipped: 0 };
  }

  const artifacts: Artifact[] = [];

  for (let i = 0; i < data.artifacts.length; i++) {
    const a = data.artifacts[i] as GOODArtifact;

    const slot = SLOT_MAP[String(a.slotKey ?? '')];
    if (!slot) {
      warnings.push(`Artifact #${i + 1}: unknown slot "${a.slotKey}" — skipped`);
      skipped++;
      continue;
    }

    const mainStatMapped = STAT_MAP[String(a.mainStatKey ?? '')];
    if (!mainStatMapped) {
      warnings.push(`Artifact #${i + 1}: unknown main stat "${a.mainStatKey}" — skipped`);
      skipped++;
      continue;
    }

    const rarity = Number(a.rarity);
    if (!Number.isInteger(rarity) || rarity < 1 || rarity > 5) {
      warnings.push(`Artifact #${i + 1}: invalid rarity "${a.rarity}" — skipped`);
      skipped++;
      continue;
    }

    const level = Number(a.level);
    if (!Number.isFinite(level) || level < 0 || level > 20) {
      warnings.push(`Artifact #${i + 1}: invalid level "${a.level}" — skipped`);
      skipped++;
      continue;
    }

    const substats: SubstatEntry[] = [];
    const rawSubs = Array.isArray(a.substats) ? a.substats : [];

    for (const sub of rawSubs) {
      if (typeof sub !== 'object' || sub === null) continue;
      const s = sub as { key?: unknown; value?: unknown };
      const key = String(s.key ?? '');
      if (!key) continue; // empty key — skip silently

      const mappedStat = STAT_MAP[key];
      if (!mappedStat) {
        warnings.push(`Artifact #${i + 1}: unknown substat key "${key}" — ignored`);
        continue;
      }
      if (!VALID_SUBSTATS.has(mappedStat)) {
        // e.g. heal_ or elemental% appearing as a substat (shouldn't happen)
        warnings.push(`Artifact #${i + 1}: "${key}" cannot be a substat — ignored`);
        continue;
      }

      const value = Number(s.value);
      if (!Number.isFinite(value) || value <= 0) continue;

      substats.push({ stat: mappedStat as Substat, value });
    }

    const setKey = typeof a.setKey === 'string' && a.setKey ? a.setKey : undefined;
    // GOOD `location` is the character key the piece is equipped to ("" = unequipped).
    const location = typeof a.location === 'string' && a.location ? a.location : undefined;

    artifacts.push({
      id: `imported_${++idCounter}_${i}`,
      slot,
      rarity: rarity as Rarity,
      level,
      mainStat: mainStatMapped as MainStat,
      substats,
      // GOOD format doesn't indicate 3-liner; default to false (slight overestimate of ceiling, OK for screening)
      is3Line: false,
      set: setKey,
      location,
    });
  }

  return { artifacts, warnings, skipped };
}
