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

/**
 * Returns the artifact's unactivated (preview) substats — the 4th stat shown on
 * a +0 3-liner before it's rolled. Tolerant of the casing variants different
 * GOOD scanners emit (`unactivatedSubstats` / `unactivatedSubStats`).
 */
function unactivatedSubstats(a: GOODArtifact): unknown[] {
  const raw = a.unactivatedSubstats ?? a.unactivatedSubStats;
  return Array.isArray(raw) ? raw : [];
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

    // New Genshin preview system: a +0 3-liner shows its 4th substat before it's
    // rolled. GOOD exporters carry it in a separate "unactivatedSubstats" field.
    // It's a GUARANTEED roll at +4, so it must count as the artifact's 4th substat
    // (at value 0 for now) — otherwise the comparison, Roll Mode, and ceiling math
    // all treat the piece as a 3-substat artifact and understate its potential.
    const rawUnactivated = unactivatedSubstats(a);
    let has3LinePreview = false;
    for (const sub of rawUnactivated) {
      if (typeof sub !== 'object' || sub === null) continue;
      const s = sub as { key?: unknown };
      const key = String(s.key ?? '');
      if (!key) continue;
      const mappedStat = STAT_MAP[key];
      if (!mappedStat || !VALID_SUBSTATS.has(mappedStat)) continue;
      if (substats.some(existing => existing.stat === mappedStat)) continue; // already present
      // Value 0 = not yet rolled; the scorer treats it as a weighted-0 stat that
      // remaining rolls can land on (which is exactly what happens at +4).
      substats.push({ stat: mappedStat as Substat, value: 0 });
      has3LinePreview = true;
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
      // A piece with an unactivated (preview) 4th substat is a 3-liner: the +4
      // upgrade is consumed confirming that stat rather than strengthening one.
      // Without the preview field present, GOOD can't distinguish 3- vs 4-liner,
      // so default to false (slight ceiling overestimate, OK for screening).
      is3Line: has3LinePreview,
      set: setKey,
      location,
    });
  }

  return { artifacts, warnings, skipped };
}
