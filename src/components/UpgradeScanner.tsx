import { useEffect, useMemo, useState } from 'react';
import type { Artifact, ArtifactSlot } from '../types/artifact';
import type { BuildProfile } from '../types/build';
import type { EvaluationResult } from '../types/evaluation';
import type { ImportResult } from '../lib/goodImporter';
import type { ScanCandidate, UpgradeVerdict, Strictness } from '../lib/scanner';
import { scanForUpgrades, equippedFromLocation, locationsInScan } from '../lib/scanner';
import { requiredSets } from '../lib/sets';
import { GOOD_LOCATION_BY_ID } from '../data/characters';
import { setLabel } from '../data/sets';
import { DISPLAY_DECIMALS, IS_PERCENT } from '../data/substats';
import { MAIN_STAT_LABELS } from '../data/mainStats';

const SLOT_ORDER: ArtifactSlot[] = ['flower', 'feather', 'sands', 'goblet', 'circlet'];

const SLOT_SHORT: Record<ArtifactSlot, string> = {
  flower:  'Flower',
  feather: 'Feather',
  sands:   'Sands',
  goblet:  'Goblet',
  circlet: 'Circlet',
};

const SUB_LABELS: Record<string, string> = {
  hp: 'HP', 'hp%': 'HP%', atk: 'ATK', 'atk%': 'ATK%', def: 'DEF', 'def%': 'DEF%',
  em: 'EM', er: 'ER', cr: 'CR', cd: 'CD',
};

const VERDICT_META: Record<UpgradeVerdict, { label: string; color: string }> = {
  likely: { label: 'Likely upgrade', color: '#4ade80' },
  maybe:  { label: 'Maybe',          color: '#facc15' },
  fodder: { label: 'Fodder',         color: '#f87171' },
};

interface Props {
  importResult: ImportResult;
  profile: BuildProfile;
  /** Pieces committed as equipped this session (e.g. rolled up in Roll Mode). */
  manualEquipped?: Partial<Record<ArtifactSlot, Artifact>>;
  onClear: () => void;
  /** Persist the chosen equipped-character location onto the profile (if custom). */
  onLinkCharacter?: (location: string) => void;
  /** Start a Roll Mode session for a candidate vs the equipped piece in its slot. */
  onRollThis?: (artifact: Artifact, equipped: Artifact | null) => void;
}

function substatLine(result: EvaluationResult) {
  return result.substats.map(s => {
    const dec = DISPLAY_DECIMALS[s.stat];
    const suffix = IS_PERCENT[s.stat] ? '%' : '';
    return (
      <span key={s.stat} className={`scan-sub${s.weight > 0 ? ' scan-sub--weighted' : ''}`}>
        {SUB_LABELS[s.stat]} {s.value.toFixed(dec)}{suffix}
      </span>
    );
  });
}

export default function UpgradeScanner({ importResult, profile, manualEquipped, onClear, onLinkCharacter, onRollThis }: Props) {
  const { artifacts } = importResult;
  const [hideFodder, setHideFodder] = useState(true);
  const [enforceSet, setEnforceSet] = useState(true);
  const [strictness, setStrictness] = useState<Strictness>('medium');

  const req = profile.setRequirement;
  const reqSets = requiredSets(req);
  const setLabelText =
    !req || req.mode === 'none'
      ? null
      : req.mode === '4pc'
        ? `4pc ${setLabel(req.set)}`
        : `2pc ${setLabel(req.sets[0])} + 2pc ${setLabel(req.sets[1])}`;

  // Characters present in the scan (by GOOD location), with piece counts.
  const scanLocations = useMemo(() => locationsInScan(artifacts), [artifacts]);

  // Best guess for which character this build is: explicit profile link →
  // preset's mapped location → the location with the most equipped pieces.
  const presetLocation = profile.characterId ? GOOD_LOCATION_BY_ID[profile.characterId] : undefined;
  const defaultLocation =
    (profile.equippedLocation && scanLocations.some(l => l.location === profile.equippedLocation)
      ? profile.equippedLocation
      : undefined) ??
    (presetLocation && scanLocations.some(l => l.location === presetLocation) ? presetLocation : undefined) ??
    scanLocations[0]?.location;

  const [location, setLocation] = useState<string | undefined>(defaultLocation);
  // Manual per-slot overrides: slot -> artifact id chosen as "equipped".
  const [overrides, setOverrides] = useState<Partial<Record<ArtifactSlot, string>>>({});

  // Re-seed selection when the profile or scan changes (e.g. switch character).
  useEffect(() => {
    setLocation(defaultLocation);
    setOverrides({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, defaultLocation]);

  function handlePickLocation(loc: string) {
    setLocation(loc);
    setOverrides({});
    if (loc && profile.isCustom && loc !== profile.equippedLocation) onLinkCharacter?.(loc);
  }

  const autoEquipped = useMemo(
    () => (location ? equippedFromLocation(artifacts, location) : {}),
    [artifacts, location],
  );

  const equipped = useMemo(() => {
    const byId = new Map(artifacts.map(a => [a.id, a]));
    // Precedence (low → high): auto-detected loadout → pieces equipped this
    // session via Roll Mode → an explicit per-slot pick in this scanner.
    const merged: Partial<Record<ArtifactSlot, Artifact>> = { ...autoEquipped, ...manualEquipped };
    for (const [slot, id] of Object.entries(overrides) as [ArtifactSlot, string][]) {
      const a = byId.get(id);
      if (a) merged[slot] = a;
    }
    return merged;
  }, [artifacts, autoEquipped, manualEquipped, overrides]);

  const report = useMemo(
    () => scanForUpgrades(artifacts, equipped, profile, { enforceSet, strictness }),
    [artifacts, equipped, profile, enforceSet, strictness],
  );

  const equippedCount = SLOT_ORDER.filter(s => equipped[s]).length;

  return (
    <div className="scanner-panel">
      <div className="scanner-header">
        <div className="scanner-title">
          <h2>Upgrade Scan — {profile.name}</h2>
          <span className="scan-count">{artifacts.length} scanned</span>
          {setLabelText && <span className="scan-set-req">{setLabelText}</span>}
          <span className="scan-likely" style={{ color: VERDICT_META.likely.color }}>
            {report.likelyCount} likely upgrade{report.likelyCount !== 1 ? 's' : ''}
          </span>
        </div>
        <label className="scan-toggle scan-strictness">
          Strictness
          <select value={strictness} onChange={e => setStrictness(e.target.value as Strictness)}>
            <option value="strict">Strict</option>
            <option value="medium">Medium</option>
            <option value="lenient">Lenient</option>
          </select>
        </label>
        {reqSets.length > 0 && (
          <label className="scan-toggle">
            <input type="checkbox" checked={enforceSet} onChange={e => setEnforceSet(e.target.checked)} />
            Enforce set
          </label>
        )}
        <label className="scan-toggle">
          <input type="checkbox" checked={hideFodder} onChange={e => setHideFodder(e.target.checked)} />
          Hide fodder
        </label>
        <button className="modal-close" onClick={onClear} aria-label="Clear scan">✕</button>
      </div>

      <div className="scan-equipped-bar">
        <label className="scan-equipped-bar-label">
          Equipped character:
          {scanLocations.length > 0 ? (
            <select value={location ?? ''} onChange={e => handlePickLocation(e.target.value)}>
              <option value="">— none / empty —</option>
              {scanLocations.map(({ location: loc, count }) => (
                <option key={loc} value={loc}>{loc} ({count})</option>
              ))}
            </select>
          ) : (
            <span className="scan-equipped-info scan-equipped-none"> no equipped pieces in scan</span>
          )}
        </label>
        <span className="scan-equipped-bar-count">
          {equippedCount}/5 slots equipped
        </span>
      </div>

      <div className="scan-loadout">
        {SLOT_ORDER.map(slot => {
          const a = equipped[slot];
          return (
            <div key={slot} className={`scan-loadout-card${a ? '' : ' scan-loadout-card--empty'}`}>
              <span className="scan-loadout-slot">{SLOT_SHORT[slot]}</span>
              {a ? (
                <>
                  <span className="scan-loadout-main">{MAIN_STAT_LABELS[a.mainStat]}</span>
                  <span className="scan-loadout-lvl">+{a.level}</span>
                  {a.set && <span className="scan-loadout-set">{setLabel(a.set)}</span>}
                  <div className="scan-loadout-subs">
                    {a.substats.map(s => (
                      <span key={s.stat} className="scan-loadout-sub">
                        {SUB_LABELS[s.stat]} {s.value.toFixed(DISPLAY_DECIMALS[s.stat])}{IS_PERCENT[s.stat] ? '%' : ''}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <span className="scan-loadout-empty">empty</span>
              )}
            </div>
          );
        })}
      </div>

      {!location && (
        <p className="scan-note">
          No equipped character selected — candidates are compared against empty slots.
          Pick your character above (or set equipped pieces per slot below) to find real upgrades.
        </p>
      )}
      {location && equippedCount < 5 && (
        <p className="scan-note">
          Only {equippedCount}/5 equipped pieces found for “{location}”. Empty slots treat any
          usable artifact as an upgrade. Set the missing pieces per slot below to refine.
        </p>
      )}
      {enforceSet && reqSets.length > 0 && report.offPieceSlot === null && (
        <p className="scan-note">
          Off-piece slot not pinned down (equipped loadout is incomplete or all on-set).
          Off-set pieces are shown as possible off-pieces — confirm by setting your equipped pieces.
        </p>
      )}

      <div className="scanner-slots">
        {report.slots.map(slotScan => {
          const slotCandidates = hideFodder
            ? slotScan.candidates.filter(c => c.verdict !== 'fodder')
            : slotScan.candidates;
          const slotArtifacts = artifacts.filter(a => a.slot === slotScan.slot);

          return (
            <section key={slotScan.slot} className="scan-slot">
              <header className="scan-slot-head">
                <h3>{SLOT_SHORT[slotScan.slot]}</h3>
                {enforceSet && reqSets.length > 0 && (
                  slotScan.isOffPieceSlot
                    ? <span className="scan-slot-tag scan-slot-tag--off">off-piece · any set</span>
                    : <span className="scan-slot-tag">{setLabelText?.replace(/^4pc /, '')}</span>
                )}
                <EquippedPicker
                  slot={slotScan.slot}
                  equipped={slotScan.equipped}
                  equippedPct={slotScan.equippedPct}
                  options={slotArtifacts}
                  selectedId={equipped[slotScan.slot]?.id}
                  onSelect={id =>
                    setOverrides(prev => ({ ...prev, [slotScan.slot]: id }))
                  }
                />
              </header>

              {slotCandidates.length === 0 ? (
                <p className="scan-empty">
                  {slotScan.candidates.length === 0
                    ? 'No artifacts scanned for this slot.'
                    : 'No upgrades — all candidates are fodder.'}
                </p>
              ) : (
                <ul className="scan-candidates">
                  {slotCandidates.map(c => (
                    <CandidateRow
                      key={c.result.artifact.id}
                      candidate={c}
                      onRoll={onRollThis
                        ? () => onRollThis(c.result.artifact, equipped[slotScan.slot] ?? null)
                        : undefined}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function EquippedPicker({
  slot, equipped, equippedPct, options, selectedId, onSelect,
}: {
  slot: ArtifactSlot;
  equipped: EvaluationResult | null;
  equippedPct: number;
  options: Artifact[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="scan-equipped">
      <span className="scan-equipped-label">Equipped:</span>
      {equipped ? (
        <span className="scan-equipped-info">
          {MAIN_STAT_LABELS[equipped.artifact.mainStat]} · {equippedPct.toFixed(0)}%
        </span>
      ) : (
        <span className="scan-equipped-info scan-equipped-none">none</span>
      )}
      {options.length > 0 && (
        <select
          className="scan-equipped-select"
          value={selectedId ?? ''}
          onChange={e => onSelect(e.target.value)}
          aria-label={`Set equipped ${slot}`}
        >
          <option value="" disabled>set equipped…</option>
          {options.map(a => (
            <option key={a.id} value={a.id}>
              +{a.level} {MAIN_STAT_LABELS[a.mainStat]} {a.set ? `(${setLabel(a.set)})` : ''}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function CandidateRow({ candidate, onRoll }: { candidate: ScanCandidate; onRoll?: () => void }) {
  const { result, marginPct, verdict, isOffPiece, offSetBlocked } = candidate;
  const meta = VERDICT_META[verdict];
  const set = result.artifact.set;
  return (
    <li className="scan-candidate">
      <span className="scan-cand-level">+{result.artifact.level}</span>
      <span className="scan-cand-main">{MAIN_STAT_LABELS[result.artifact.mainStat]}</span>
      <span className="scan-cand-subs">
        {substatLine(result)}
        {set && <span className="scan-cand-set">{setLabel(set)}</span>}
        {isOffPiece && <span className="scan-badge scan-badge--off">off-piece</span>}
        {offSetBlocked && <span className="scan-badge scan-badge--blocked">off-set</span>}
      </span>
      <span className="scan-cand-margin" style={{ color: meta.color }}>
        {marginPct >= 0 ? '+' : ''}{marginPct.toFixed(0)}%
      </span>
      <span className="scan-cand-verdict" style={{ color: meta.color }}>{meta.label}</span>
      {onRoll && (
        <button type="button" className="scan-cand-roll" onClick={onRoll} title="Track this piece in Roll Mode">
          Roll this →
        </button>
      )}
    </li>
  );
}
