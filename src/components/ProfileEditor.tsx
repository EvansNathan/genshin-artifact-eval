import { useState, useId } from 'react';
import type { BuildProfile, MainStatPreferences, SetRequirement, SubstatTiers } from '../types/build';
import type { MainStat, Substat } from '../types/artifact';
import { SUBSTAT_LABELS } from '../data/substats';
import { VALID_MAIN_STATS, MAIN_STAT_LABELS } from '../data/mainStats';
import { ARTIFACT_SET_OPTIONS } from '../data/sets';

const ALL_SUBSTATS: Substat[] = ['hp', 'hp%', 'atk', 'atk%', 'def', 'def%', 'er', 'em', 'cr', 'cd'];
const FLEX_SLOTS = ['sands', 'goblet', 'circlet'] as const;
type FlexSlot = (typeof FLEX_SLOTS)[number];

const SLOT_LABELS: Record<FlexSlot, string> = {
  sands: 'Sands',
  goblet: 'Goblet',
  circlet: 'Circlet',
};

/** A substat's tier within a build, or 'none' when not wanted. */
type Tier = 'none' | 'minor' | 'good' | 'ideal';
const TIER_CYCLE: Tier[] = ['none', 'minor', 'good', 'ideal'];

const TIER_META: Record<Tier, { label: string; className: string }> = {
  none:  { label: '—',     className: 'tier-none' },
  minor: { label: 'Minor', className: 'tier-minor' },
  good:  { label: 'Good',  className: 'tier-good' },
  ideal: { label: 'Ideal', className: 'tier-ideal' },
};

function makeId() {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Flattens a SubstatTiers into a per-stat tier lookup for the editor. */
function tiersToMap(tiers: SubstatTiers): Record<Substat, Tier> {
  const map = {} as Record<Substat, Tier>;
  for (const s of ALL_SUBSTATS) map[s] = 'none';
  for (const s of tiers.minor) map[s] = 'minor';
  for (const s of tiers.good) map[s] = 'good';
  for (const s of tiers.ideal) map[s] = 'ideal';
  return map;
}

/** Collapses the editor's per-stat map back into a SubstatTiers. */
function mapToTiers(map: Record<Substat, Tier>): SubstatTiers {
  const tiers: SubstatTiers = { ideal: [], good: [], minor: [] };
  for (const s of ALL_SUBSTATS) {
    if (map[s] === 'ideal') tiers.ideal.push(s);
    else if (map[s] === 'good') tiers.good.push(s);
    else if (map[s] === 'minor') tiers.minor.push(s);
  }
  return tiers;
}

interface Props {
  initial?: BuildProfile;
  onSave: (profile: BuildProfile) => void;
  onClose: () => void;
}

export default function ProfileEditor({ initial, onSave, onClose }: Props) {
  const uid = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [tierMap, setTierMap] = useState<Record<Substat, Tier>>(
    tiersToMap(initial?.substatTiers ?? { ideal: [], good: [], minor: [] }),
  );
  const [mainPrefs, setMainPrefs] = useState<MainStatPreferences>(
    initial?.mainStatPreferences ?? { sands: [], goblet: [], circlet: [] },
  );
  const initialReq = initial?.setRequirement ?? { mode: 'none' as const };
  const [setMode, setSetMode] = useState<SetRequirement['mode']>(initialReq.mode);
  const [setA, setSetA] = useState(
    initialReq.mode === '4pc' ? initialReq.set
      : initialReq.mode === '2pc2pc' ? initialReq.sets[0]
      : '',
  );
  const [setB, setSetB] = useState(initialReq.mode === '2pc2pc' ? initialReq.sets[1] : '');
  const [error, setError] = useState('');

  function buildSetRequirement(): SetRequirement {
    if (setMode === '4pc') return { mode: '4pc', set: setA };
    if (setMode === '2pc2pc') return { mode: '2pc2pc', sets: [setA, setB] };
    return { mode: 'none' };
  }

  function cycleTier(stat: Substat) {
    setTierMap(prev => {
      const idx = TIER_CYCLE.indexOf(prev[stat]);
      const next = TIER_CYCLE[(idx + 1) % TIER_CYCLE.length];
      return { ...prev, [stat]: next };
    });
  }

  function toggleMainStat(slot: FlexSlot, stat: MainStat) {
    setMainPrefs(prev => {
      const current = prev[slot];
      const idx = current.indexOf(stat);
      if (idx >= 0) {
        return { ...prev, [slot]: current.filter(s => s !== stat) };
      } else {
        return { ...prev, [slot]: [...current, stat] };
      }
    });
  }

  function handleSave() {
    if (!name.trim()) {
      setError('Profile name is required.');
      return;
    }
    const substatTiers = mapToTiers(tierMap);
    if (substatTiers.ideal.length === 0 && substatTiers.good.length === 0 && substatTiers.minor.length === 0) {
      setError('Pick at least one desired substat.');
      return;
    }
    if (setMode === '4pc' && !setA) {
      setError('Pick a set for the 4-piece requirement.');
      return;
    }
    if (setMode === '2pc2pc') {
      if (!setA || !setB) { setError('Pick both sets for the 2+2 requirement.'); return; }
      if (setA === setB) { setError('The two 2-piece sets must be different.'); return; }
    }
    const profile: BuildProfile = {
      id: initial?.id ?? makeId(),
      name: name.trim(),
      notes: notes.trim() || undefined,
      isCustom: true,
      substatTiers,
      // Derived by the store on save; placeholder keeps the type happy.
      substatWeights: {},
      mainStatPreferences: mainPrefs,
      setRequirement: buildSetRequirement(),
    };
    onSave(profile);
  }

  function handleOverlayClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-panel">
        <div className="modal-header">
          <h2>{initial ? 'Edit Profile' : 'New Build Profile'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="modal-body">
          <div className="form-row">
            <label htmlFor={`${uid}-name`}>Profile Name *</label>
            <input
              id={`${uid}-name`}
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              placeholder="e.g. My DPS Build"
            />
          </div>

          <div className="form-row">
            <label htmlFor={`${uid}-notes`}>Notes (optional)</label>
            <input
              id={`${uid}-notes`}
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Hu Tao Vaporize"
            />
          </div>

          <div className="profile-section">
            <h3>Desired Substats</h3>
            <p className="profile-section-hint">
              Click a stat to cycle its priority &nbsp;·&nbsp;
              <span className="tier-ideal-text">Ideal</span> &gt;
              <span className="tier-good-text"> Good</span> &gt;
              <span className="tier-minor-text"> Minor</span>.
              Tip: characters with crit resonance/passives often want crit as Good, not Ideal.
            </p>
            <div className="tier-grid">
              {ALL_SUBSTATS.map(stat => {
                const tier = tierMap[stat];
                const meta = TIER_META[tier];
                return (
                  <button
                    key={stat}
                    type="button"
                    className={`tier-chip ${meta.className}`}
                    onClick={() => { cycleTier(stat); setError(''); }}
                    aria-label={`${SUBSTAT_LABELS[stat]}: ${meta.label}`}
                  >
                    <span className="tier-chip-stat">{SUBSTAT_LABELS[stat]}</span>
                    <span className="tier-chip-tier">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="profile-section">
            <h3>Set Requirement</h3>
            <p className="profile-section-hint">
              4pc = 4 of one set + 1 free off-piece &nbsp;·&nbsp; 2+2 = two sets, 2 each + 1 off-piece.
            </p>
            <div className="set-req-row">
              <select
                value={setMode}
                onChange={e => { setSetMode(e.target.value as SetRequirement['mode']); setError(''); }}
                className="set-req-mode"
              >
                <option value="none">No set requirement</option>
                <option value="4pc">4-piece set</option>
                <option value="2pc2pc">2-piece + 2-piece</option>
              </select>
              {setMode !== 'none' && (
                <select value={setA} onChange={e => { setSetA(e.target.value); setError(''); }}>
                  <option value="">{setMode === '2pc2pc' ? 'First set…' : 'Choose set…'}</option>
                  {ARTIFACT_SET_OPTIONS.map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              )}
              {setMode === '2pc2pc' && (
                <select value={setB} onChange={e => { setSetB(e.target.value); setError(''); }}>
                  <option value="">Second set…</option>
                  {ARTIFACT_SET_OPTIONS.map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="profile-section">
            <h3>Main Stat Preferences</h3>
            <p className="profile-section-hint">
              First checked = Ideal &nbsp;·&nbsp; rest = Acceptable &nbsp;·&nbsp; unchecked = Poor
            </p>
            {FLEX_SLOTS.map(slot => (
              <div key={slot} className="main-pref-slot">
                <div className="main-pref-slot-label">{SLOT_LABELS[slot]}</div>
                <div className="main-pref-options">
                  {VALID_MAIN_STATS[slot].map(stat => {
                    const checked = mainPrefs[slot].includes(stat);
                    const isIdeal = mainPrefs[slot][0] === stat;
                    return (
                      <label
                        key={stat}
                        className={`main-pref-option${checked ? (isIdeal ? ' pref-ideal' : ' pref-acceptable') : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMainStat(slot, stat)}
                        />
                        {MAIN_STAT_LABELS[stat]}
                        {isIdeal && <span className="pref-badge">Ideal</span>}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {error && <p className="form-error">{error}</p>}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="submit-btn modal-save-btn" onClick={handleSave}>
            {initial ? 'Save Changes' : 'Create Profile'}
          </button>
        </div>
      </div>
    </div>
  );
}
