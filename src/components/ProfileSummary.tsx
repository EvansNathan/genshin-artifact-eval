import { useState } from 'react';
import type { BuildProfile } from '../types/build';
import type { MainStat, Substat } from '../types/artifact';
import { SUBSTAT_LABELS } from '../data/substats';
import { VALID_MAIN_STATS, MAIN_STAT_LABELS } from '../data/mainStats';
import { setLabel } from '../data/sets';

const FLEX_SLOTS = ['sands', 'goblet', 'circlet'] as const;
type FlexSlot = (typeof FLEX_SLOTS)[number];

const SLOT_LABELS: Record<FlexSlot, string> = {
  sands: 'Sands',
  goblet: 'Goblet',
  circlet: 'Circlet',
};

/** Substat tiers, highest priority first, with the chip class used in the editor. */
const TIER_ROWS: { key: 'ideal' | 'good' | 'minor'; label: string; className: string }[] = [
  { key: 'ideal', label: 'Ideal', className: 'tier-ideal' },
  { key: 'good', label: 'Good', className: 'tier-good' },
  { key: 'minor', label: 'Minor', className: 'tier-minor' },
];

function setRequirementText(profile: BuildProfile): string {
  const req = profile.setRequirement ?? { mode: 'none' };
  if (req.mode === '4pc') return `4pc ${setLabel(req.set)}`;
  if (req.mode === '2pc2pc') return `2pc ${setLabel(req.sets[0])} + 2pc ${setLabel(req.sets[1])}`;
  return 'No set requirement';
}

interface Props {
  profile: BuildProfile;
}

/** Read-only view of a BuildProfile's substat tiers, set goal, and main-stat prefs. */
export default function ProfileSummary({ profile }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="profile-summary">
      <button
        type="button"
        className="profile-summary-toggle"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        <span className={`profile-summary-caret${open ? ' open' : ''}`}>▸</span>
        {open ? 'Hide' : 'Show'} build details
      </button>

      {open && (
        <div className="profile-summary-body">
          <div className="profile-section">
            <h3>Desired Substats</h3>
            <div className="profile-summary-tiers">
              {TIER_ROWS.map(row => {
                const stats = profile.substatTiers[row.key] as Substat[];
                return (
                  <div key={row.key} className="profile-summary-tier-row">
                    <span className={`profile-summary-tier-label ${row.className}`}>{row.label}</span>
                    <div className="profile-summary-chips">
                      {stats.length === 0 ? (
                        <span className="profile-summary-empty">—</span>
                      ) : (
                        stats.map(s => (
                          <span key={s} className={`tier-chip ${row.className}`}>
                            <span className="tier-chip-stat">{SUBSTAT_LABELS[s]}</span>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="profile-section">
            <h3>Set Requirement</h3>
            <p className="profile-summary-line">{setRequirementText(profile)}</p>
          </div>

          <div className="profile-section">
            <h3>Main Stat Preferences</h3>
            {FLEX_SLOTS.map(slot => {
              const prefs = profile.mainStatPreferences[slot];
              return (
                <div key={slot} className="main-pref-slot">
                  <div className="main-pref-slot-label">{SLOT_LABELS[slot]}</div>
                  <div className="main-pref-options">
                    {prefs.length === 0 ? (
                      <span className="profile-summary-empty">Any</span>
                    ) : (
                      prefs.map((stat: MainStat, i) => (
                        <span
                          key={stat}
                          className={`main-pref-option ${i === 0 ? 'pref-ideal' : 'pref-acceptable'}`}
                        >
                          {MAIN_STAT_LABELS[stat]}
                          {i === 0 && <span className="pref-badge">Ideal</span>}
                        </span>
                      ))
                    )}
                    {/* Show valid slots that aren't wanted as muted "Poor" context. */}
                    {VALID_MAIN_STATS[slot]
                      .filter(stat => !prefs.includes(stat))
                      .map(stat => (
                        <span key={stat} className="main-pref-option pref-poor">
                          {MAIN_STAT_LABELS[stat]}
                        </span>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
