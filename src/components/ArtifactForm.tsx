import { useState } from 'react';
import type { Artifact, ArtifactSlot, MainStat, Rarity, Substat, SubstatEntry } from '../types/artifact';
import { VALID_MAIN_STATS, MAIN_STAT_LABELS, SLOT_LABELS, MAX_LEVEL_BY_RARITY, MAX_UPGRADES_BY_RARITY } from '../data/mainStats';
import { SUBSTAT_LABELS, IS_PERCENT, MAX_ROLL_VALUES, SUBSTAT_ROLL_TIERS, DISPLAY_DECIMALS } from '../data/substats';
import { validateArtifact, type ArtifactValidation } from '../lib/validator';

const SLOTS: ArtifactSlot[] = ['flower', 'feather', 'sands', 'goblet', 'circlet'];
const ALL_SUBSTATS = Object.keys(MAX_ROLL_VALUES[5]) as Substat[];

interface Props {
  onSubmit: (artifact: Artifact) => void;
}

interface SubstatRow {
  stat: Substat | '';
  value: string;
}

const EMPTY_ROW: SubstatRow = { stat: '', value: '' };

export default function ArtifactForm({ onSubmit }: Props) {
  const [slot, setSlot] = useState<ArtifactSlot>('flower');
  const [rarity, setRarity] = useState<Rarity>(5);
  const [level, setLevel] = useState(0);
  const [mainStat, setMainStat] = useState<MainStat>(VALID_MAIN_STATS['flower'][0]);
  const [rows, setRows] = useState<SubstatRow[]>([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
  const [is3Line, setIs3Line] = useState(false);
  const [error, setError] = useState('');
  const [validation, setValidation] = useState<ArtifactValidation | null>(null);

  function handleSlotChange(newSlot: ArtifactSlot) {
    setSlot(newSlot);
    setMainStat(VALID_MAIN_STATS[newSlot][0]);
  }

  function updateRow(index: number, field: keyof SubstatRow, value: string) {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, [field]: value } : r));
  }

  function addRollToRow(index: number, rollValue: number) {
    const current = parseFloat(rows[index].value) || 0;
    const isInitialRoll = current === 0;

    if (!isInitialRoll) {
      const upgradesDone = Math.floor(level / 4);
      const maxUpgrades = MAX_UPGRADES_BY_RARITY[rarity] - (is3Line ? 1 : 0);
      if (upgradesDone >= maxUpgrades) return;
    }

    const next = parseFloat((current + rollValue).toFixed(2));
    updateRow(index, 'value', String(next));

    if (!isInitialRoll) {
      setLevel(prev => Math.min(prev + 4, MAX_LEVEL_BY_RARITY[rarity]));
    }

    setValidation(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setValidation(null);

    const filledRows = rows.filter(r => r.stat !== '');
    if (filledRows.length < 3) {
      setError('Enter at least 3 substats.');
      return;
    }

    const stats = filledRows.map(r => r.stat);
    if (new Set(stats).size !== stats.length) {
      setError('Duplicate substats are not allowed.');
      return;
    }

    for (const r of filledRows) {
      const v = parseFloat(r.value);
      if (isNaN(v) || v <= 0) {
        setError(`Invalid value for ${SUBSTAT_LABELS[r.stat as Substat]}.`);
        return;
      }
    }

    const substats: SubstatEntry[] = filledRows.map(r => ({
      stat: r.stat as Substat,
      value: parseFloat(r.value),
    }));

    if (substats.some(s => s.stat === mainStat)) {
      setError('Main stat cannot also be a substat.');
      return;
    }

    const filledCount = filledRows.length;
    const artifact: Artifact = {
      id: crypto.randomUUID(),
      slot,
      rarity,
      level,
      mainStat,
      substats,
      // A 3-liner is only meaningful when all 4 stats are visible (new preview system).
      // At level ≥ 4 the distinction no longer affects remaining rolls.
      is3Line: is3Line && filledCount === 4 && level < 4,
    };

    const result = validateArtifact(artifact);
    setValidation(result);
    if (!result.valid) return; // per-substat errors shown inline

    onSubmit(artifact);
  }

  const validMainStats = VALID_MAIN_STATS[slot];
  const usedStats = rows.filter(r => r.stat !== '').map(r => r.stat as Substat);
  const maxLevel = MAX_LEVEL_BY_RARITY[rarity];
  const upgradesDone = Math.floor(level / 4);
  const maxUpgrades = MAX_UPGRADES_BY_RARITY[rarity] - (is3Line ? 1 : 0);
  const rollButtonsDisabled = upgradesDone >= maxUpgrades;
  const allFourFilled = rows.every(r => r.stat !== '');
  const show3LineToggle = allFourFilled && level < 4;

  return (
    <form onSubmit={handleSubmit} className="artifact-form">
      <h2>Artifact Details</h2>

      <div className="form-row">
        <label>Rarity</label>
        <select
          value={rarity}
          onChange={e => {
            const r = Number(e.target.value) as Rarity;
            setRarity(r);
            setLevel(prev => Math.min(prev, MAX_LEVEL_BY_RARITY[r]));
            setValidation(null);
          }}
        >
          {([1, 2, 3, 4, 5] as Rarity[]).map(r => (
            <option key={r} value={r}>{'★'.repeat(r)}</option>
          ))}
        </select>
      </div>

      <div className="form-row">
        <label>Slot</label>
        <select value={slot} onChange={e => handleSlotChange(e.target.value as ArtifactSlot)}>
          {SLOTS.map(s => (
            <option key={s} value={s}>{SLOT_LABELS[s]}</option>
          ))}
        </select>
      </div>

      <div className="form-row">
        <label>Main Stat</label>
        <select value={mainStat} onChange={e => setMainStat(e.target.value as MainStat)}>
          {validMainStats.map(ms => (
            <option key={ms} value={ms}>{MAIN_STAT_LABELS[ms]}</option>
          ))}
        </select>
      </div>

      <div className="form-row">
        <label>Level</label>
        <input
          type="number"
          min={0}
          max={maxLevel}
          step={4}
          value={level}
          onChange={e => setLevel(Math.min(Number(e.target.value), maxLevel))}
        />
      </div>

      <div className="substats-section">
        <h3>Substats</h3>
        {rows.map((row, i) => {
          const availableStats = ALL_SUBSTATS.filter(
            s => s === row.stat || (!usedStats.includes(s) && s !== mainStat)
          );
          const substatError = validation && row.stat
            ? validation.substats.find(s => s.stat === row.stat && !s.valid)
            : null;
          const substatRolls = validation && row.stat
            ? validation.substats.find(s => s.stat === row.stat)?.rollCount
            : null;

          const tiers = row.stat ? SUBSTAT_ROLL_TIERS[rarity][row.stat as Substat] : null;
          const dec = row.stat ? DISPLAY_DECIMALS[row.stat as Substat] : 0;
          const suffix = row.stat && IS_PERCENT[row.stat as Substat] ? '%' : '';

          return (
            <div key={i} className="substat-row-group">
              <div className={`substat-row ${substatError ? 'substat-row--error' : ''}`}>
                <select
                  value={row.stat}
                  onChange={e => { updateRow(i, 'stat', e.target.value); setValidation(null); }}
                >
                  <option value="">-- Select --</option>
                  {availableStats.map(s => (
                    <option key={s} value={s}>{SUBSTAT_LABELS[s]}</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder={row.stat ? `e.g. ${(MAX_ROLL_VALUES[rarity][row.stat as Substat] * 2).toFixed(1)}` : ''}
                  value={row.value}
                  onChange={e => { updateRow(i, 'value', e.target.value); setValidation(null); }}
                  disabled={!row.stat}
                />
                <span className="unit">
                  {row.stat && IS_PERCENT[row.stat as Substat] ? '%' : ''}
                </span>
                {substatRolls !== null && substatRolls !== undefined && (
                  <span className="roll-count" title="Estimated rolls into this substat">
                    ×{substatRolls}
                  </span>
                )}
              </div>
              {tiers && (
                <div className="roll-sim-row">
                  <span className="roll-sim-label">
                    {rollButtonsDisabled
                      ? 'Maxed'
                      : `${maxUpgrades - upgradesDone} left:`}
                  </span>
                  {tiers.map((tier, ti) => (
                    <button
                      key={ti}
                      type="button"
                      className={`roll-sim-btn${ti === tiers.length - 1 ? ' roll-sim-btn--max' : ''}`}
                      title={`Tier ${ti + 1}`}
                      disabled={rollButtonsDisabled}
                      onClick={() => addRollToRow(i, parseFloat(tier.toFixed(dec)))}
                    >
                      +{tier.toFixed(dec)}{suffix}
                    </button>
                  ))}
                </div>
              )}

              {substatError && (
                <p className="substat-error">{substatError.message}</p>
              )}
            </div>
          );
        })}
      </div>

      {show3LineToggle && (
        <label className="three-line-toggle">
          <input
            type="checkbox"
            checked={is3Line}
            onChange={e => { setIs3Line(e.target.checked); setValidation(null); }}
          />
          <span>
            3-line artifact
            <span className="toggle-hint"> — 4th stat is preview, not yet confirmed</span>
          </span>
        </label>
      )}

      {error && <p className="form-error">{error}</p>}
      {validation?.rollCountWarning && (
        <p className="form-warning">{validation.rollCountWarning}</p>
      )}

      <button type="submit" className="submit-btn">Evaluate</button>
    </form>
  );
}
