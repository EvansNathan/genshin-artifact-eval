import type { Artifact, Substat } from '../types/artifact';
import type { BuildProfile } from '../types/build';
import type { RollVerdict } from '../lib/rollTracker';
import { trackRoll } from '../lib/rollTracker';
import { applyRoll, isRollMaxed, maxUpgrades, upgradesDone } from '../lib/rollEditor';
import { SLOT_LABELS } from '../data/mainStats';
import {
  DISPLAY_DECIMALS, IS_PERCENT, SUBSTAT_LABELS, SUBSTAT_ROLL_TIERS,
} from '../data/substats';

const VERDICT_META: Record<RollVerdict, { label: string; color: string }> = {
  'keep-leveling': { label: 'Keep rolling',  color: '#4ade80' },
  borderline:      { label: 'Borderline',    color: '#facc15' },
  stop:            { label: 'Stop rolling',  color: '#f87171' },
  done:            { label: 'Finished',      color: '#60a5fa' },
};

interface Props {
  artifact: Artifact;
  equipped: Artifact | null;
  profile: BuildProfile;
  /** Whether there's a prior state to undo to. */
  canUndo: boolean;
  /** Log a roll: push the new artifact state up to App. */
  onRoll: (artifact: Artifact) => void;
  /** Undo the last logged roll. */
  onUndo: () => void;
  /** Commit this piece as the equipped piece for its slot (re-ranks the scan). */
  onEquip: (artifact: Artifact) => void;
  onClose: () => void;
}

/** A labelled projection bar with a marker showing the equipped bar-to-beat. */
function ProjectionBar({ label, valuePct, barPct, tone }: {
  label: string;
  valuePct: number;
  barPct: number;
  tone: 'best' | 'realistic' | 'worst';
}) {
  const clearsBar = valuePct >= barPct;
  return (
    <div className="roll-proj-row">
      <span className="roll-proj-label">{label}</span>
      <div className="roll-proj-track">
        <div className={`roll-proj-fill roll-proj-fill--${tone}`} style={{ width: `${Math.min(100, valuePct)}%` }} />
        <div className="roll-proj-marker" style={{ left: `${Math.min(100, barPct)}%` }} title="Equipped piece" />
      </div>
      <span className={`roll-proj-value${clearsBar ? ' clears' : ' short'}`}>
        {valuePct.toFixed(0)}% {clearsBar ? '✓' : '✗'}
      </span>
    </div>
  );
}

/**
 * Roll Mode: an interactive panel for a single artifact pulled from the scan.
 * Shows tier buttons per substat so you can log each in-game roll; re-projects
 * live against the equipped piece in this slot and gives a keep/stop verdict.
 */
export default function RollTracker({ artifact, equipped, profile, canUndo, onRoll, onUndo, onEquip, onClose }: Props) {
  const tracking = trackRoll(artifact, equipped, profile);
  const { candidate, equipped: equippedResult, bar, projectedPct, barPct, verdict, reason } = tracking;
  const slot = artifact.slot;
  const meta = VERDICT_META[verdict];
  const isMaxed = candidate.remainingRolls === 0;
  const maxed = isRollMaxed(artifact);
  const upgradesLeft = maxUpgrades(artifact) - upgradesDone(artifact);
  // Whether the piece, as it stands now, already beats what's equipped.
  const beatsEquipped = candidate.currentScore > bar;

  return (
    <div className="roll-tracker" style={{ borderColor: meta.color }}>
      <div className="roll-tracker-head">
        <div>
          <h3>Roll Mode — {SLOT_LABELS[slot]} <span className="roll-lvl">+{artifact.level}</span></h3>
          <p className="roll-tracker-sub">
            {equipped
              ? <>vs. equipped {SLOT_LABELS[slot]} ({barPct.toFixed(0)}% of ideal)</>
              : <>nothing equipped in this slot — any usable piece is an upgrade</>}
            {!isMaxed && <> · {candidate.remainingRolls} roll{candidate.remainingRolls !== 1 ? 's' : ''} left</>}
          </p>
        </div>
        <div className="roll-tracker-head-right">
          <div className="roll-verdict" style={{ color: meta.color, borderColor: meta.color }}>
            {meta.label}
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close roll mode">✕</button>
        </div>
      </div>

      <p className="roll-reason">{reason}</p>

      {!isMaxed && (
        <div className="roll-projections">
          <ProjectionBar label="Best case"  valuePct={projectedPct.best}      barPct={barPct} tone="best" />
          <ProjectionBar label="Realistic"  valuePct={projectedPct.realistic} barPct={barPct} tone="realistic" />
          <ProjectionBar label="Worst case" valuePct={projectedPct.worst}     barPct={barPct} tone="worst" />
          <p className="roll-proj-legend">
            <span className="roll-proj-marker-key" /> = equipped piece · bars = projected finish
          </p>
        </div>
      )}

      <div className="roll-input">
        <div className="roll-input-head">
          <span>Log your rolls</span>
          <div className="roll-input-head-right">
            <button
              type="button"
              className="roll-undo-btn"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo the last roll"
            >
              ↶ Undo
            </button>
            <span className="roll-input-budget">{maxed ? 'Maxed' : `${upgradesLeft} left`}</span>
          </div>
        </div>
        {artifact.substats.map((sub, i) => {
          const stat = sub.stat as Substat;
          const dec = DISPLAY_DECIMALS[stat];
          const suffix = IS_PERCENT[stat] ? '%' : '';
          const tiers = SUBSTAT_ROLL_TIERS[artifact.rarity][stat];
          const weight = profile.substatWeights[stat] ?? 0;
          const initial = sub.value === 0;
          // Initial roll into an empty substat is always allowed; strengthening is gated by max.
          const disabled = !initial && maxed;
          return (
            <div key={stat} className={`roll-input-row${weight > 0 ? ' roll-input-row--weighted' : ''}`}>
              <span className="roll-input-stat">{SUBSTAT_LABELS[stat]}</span>
              <span className="roll-input-val">{sub.value.toFixed(dec)}{suffix}</span>
              <div className="roll-input-tiers">
                {tiers.map((tier, ti) => {
                  const rollVal = parseFloat(tier.toFixed(dec));
                  // Preview the resulting total this roll would produce.
                  const resulting = parseFloat((sub.value + rollVal).toFixed(Math.max(2, dec)));
                  return (
                    <button
                      key={ti}
                      type="button"
                      className={`roll-sim-btn${ti === tiers.length - 1 ? ' roll-sim-btn--max' : ''}`}
                      title={`Tier ${ti + 1} → ${resulting.toFixed(dec)}${suffix}`}
                      disabled={disabled}
                      onClick={() => onRoll(applyRoll(artifact, i, rollVal))}
                    >
                      +{tier.toFixed(dec)}{suffix}
                      <span className="roll-sim-total"> ({resulting.toFixed(dec)})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="roll-actions">
        <button
          type="button"
          className={`roll-equip-btn${beatsEquipped ? ' roll-equip-btn--good' : ''}`}
          onClick={() => onEquip(artifact)}
          title="Set this as your equipped piece for this slot — re-ranks the scan"
        >
          Equip this →
        </button>
        <span className="roll-actions-hint">
          {beatsEquipped
            ? 'Beats your current piece — equipping re-ranks remaining candidates.'
            : 'Sets this as equipped for the slot (even if it’s not ahead yet).'}
        </span>
      </div>

      {equippedResult && (
        <div className="roll-equipped">
          <span className="roll-equipped-label">Equipped:</span>
          {equippedResult.substats.map(s => {
            const dec = DISPLAY_DECIMALS[s.stat];
            const suffix = IS_PERCENT[s.stat] ? '%' : '';
            return (
              <span key={s.stat} className={`scan-sub${s.weight > 0 ? ' scan-sub--weighted' : ''}`}>
                {SUBSTAT_LABELS[s.stat]} {s.value.toFixed(dec)}{suffix}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
