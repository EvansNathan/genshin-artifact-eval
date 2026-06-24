import { useState, useId } from 'react';
import type { BuildProfile, MainStatPreferences, SubstatWeights } from '../types/build';
import type { MainStat, Substat } from '../types/artifact';
import { SUBSTAT_LABELS } from '../data/substats';
import { VALID_MAIN_STATS, MAIN_STAT_LABELS } from '../data/mainStats';

const ALL_SUBSTATS: Substat[] = ['hp', 'hp%', 'atk', 'atk%', 'def', 'def%', 'er', 'em', 'cr', 'cd'];
const FLEX_SLOTS = ['sands', 'goblet', 'circlet'] as const;
type FlexSlot = (typeof FLEX_SLOTS)[number];

const SLOT_LABELS: Record<FlexSlot, string> = {
  sands: 'Sands',
  goblet: 'Goblet',
  circlet: 'Circlet',
};

function makeId() {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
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
  const [weights, setWeights] = useState<SubstatWeights>(initial?.substatWeights ?? {});
  const [mainPrefs, setMainPrefs] = useState<MainStatPreferences>(
    initial?.mainStatPreferences ?? { sands: [], goblet: [], circlet: [] },
  );
  const [error, setError] = useState('');

  function setWeight(stat: Substat, value: number) {
    setWeights(prev => ({ ...prev, [stat]: value }));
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
    const profile: BuildProfile = {
      id: initial?.id ?? makeId(),
      name: name.trim(),
      notes: notes.trim() || undefined,
      isCustom: true,
      substatWeights: weights,
      mainStatPreferences: mainPrefs,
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
            <h3>Substat Weights</h3>
            <p className="profile-section-hint">0 = ignore &nbsp;·&nbsp; 1 = best in slot</p>
            <div className="weight-grid">
              {ALL_SUBSTATS.map(stat => (
                <div key={stat} className="weight-row">
                  <label className="weight-label" htmlFor={`${uid}-w-${stat}`}>
                    {SUBSTAT_LABELS[stat]}
                  </label>
                  <input
                    id={`${uid}-w-${stat}`}
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={weights[stat] ?? 0}
                    onChange={e => setWeight(stat, Number(e.target.value))}
                    className="weight-slider"
                  />
                  <span className="weight-value">{(weights[stat] ?? 0).toFixed(2)}</span>
                </div>
              ))}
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
