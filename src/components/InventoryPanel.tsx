import { useMemo, useState } from 'react';
import type { ArtifactSlot } from '../types/artifact';
import type { BuildProfile } from '../types/build';
import type { EvaluationResult, Recommendation } from '../types/evaluation';
import type { ImportResult } from '../lib/goodImporter';
import { evaluateArtifact } from '../lib/scorer';
import { DISPLAY_DECIMALS, IS_PERCENT } from '../data/substats';
import { MAIN_STAT_LABELS } from '../data/mainStats';

const GRADE_COLORS: Record<string, string> = {
  S: '#ffd700',
  A: '#c084fc',
  B: '#60a5fa',
  C: '#4ade80',
  D: '#94a3b8',
};

const GRADE_ORDER: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, D: 4 };

const REC_COLORS: Record<Recommendation, string> = {
  keep:   '#4ade80',
  roll:   '#60a5fa',
  fodder: '#f87171',
};

const REC_LABELS: Record<Recommendation, string> = {
  keep:   'Keep',
  roll:   'Roll',
  fodder: 'Fodder',
};

const SLOT_SHORT: Record<ArtifactSlot, string> = {
  flower:  'Flower',
  feather: 'Feather',
  sands:   'Sands',
  goblet:  'Goblet',
  circlet: 'Circlet',
};

const SUB_LABELS: Record<string, string> = {
  hp:     'HP',
  'hp%':  'HP%',
  atk:    'ATK',
  'atk%': 'ATK%',
  def:    'DEF',
  'def%': 'DEF%',
  em:     'EM',
  er:     'ER',
  cr:     'CR',
  cd:     'CD',
};

type SortKey = 'grade' | 'slot' | 'level' | 'current' | 'potential';
type FilterSlot = 'all' | ArtifactSlot;
type FilterRec = 'all' | Recommendation;
type FilterSet = 'all' | string;

function formatSetKey(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').trim();
}

interface Props {
  importResult: ImportResult;
  profile: BuildProfile;
  onClear: () => void;
}

function pct(value: number, ceiling: number) {
  return ceiling > 0 ? Math.min(100, (value / ceiling) * 100) : 0;
}

export default function InventoryPanel({ importResult, profile, onClear }: Props) {
  const { artifacts, warnings, skipped } = importResult;

  const [sortKey, setSortKey] = useState<SortKey>('grade');
  const [sortAsc, setSortAsc] = useState(false);
  const [filterSlot, setFilterSlot] = useState<FilterSlot>('all');
  const [filterRec, setFilterRec] = useState<FilterRec>('all');
  const [filterSet, setFilterSet] = useState<FilterSet>('all');
  const [showWarnings, setShowWarnings] = useState(false);

  const availableSets = useMemo(() => {
    const sets = new Set<string>();
    for (const a of artifacts) if (a.set) sets.add(a.set);
    return [...sets].sort();
  }, [artifacts]);

  const results = useMemo(
    () => artifacts.map(a => evaluateArtifact(a, profile)),
    [artifacts, profile],
  );

  const gradeCounts = useMemo(() => {
    const counts: Record<string, number> = { S: 0, A: 0, B: 0, C: 0, D: 0 };
    for (const r of results) counts[r.grade]++;
    return counts;
  }, [results]);

  const filtered = useMemo(() => {
    let list = results;
    if (filterSlot !== 'all') list = list.filter(r => r.artifact.slot === filterSlot);
    if (filterRec !== 'all') list = list.filter(r => r.recommendation === filterRec);
    if (filterSet !== 'all') list = list.filter(r => r.artifact.set === filterSet);
    return list;
  }, [results, filterSlot, filterRec, filterSet]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    const slotOrder: ArtifactSlot[] = ['flower', 'feather', 'sands', 'goblet', 'circlet'];
    list.sort((a, b) => {
      let diff = 0;
      switch (sortKey) {
        case 'grade':
          diff = GRADE_ORDER[a.grade] - GRADE_ORDER[b.grade];
          if (diff === 0) diff = pct(b.maxPotential, b.idealCeiling) - pct(a.maxPotential, a.idealCeiling);
          break;
        case 'slot':
          diff = slotOrder.indexOf(a.artifact.slot) - slotOrder.indexOf(b.artifact.slot);
          break;
        case 'level':
          diff = b.artifact.level - a.artifact.level;
          break;
        case 'current':
          diff = pct(b.currentScore, b.idealCeiling) - pct(a.currentScore, a.idealCeiling);
          break;
        case 'potential':
          diff = pct(b.maxPotential, b.idealCeiling) - pct(a.maxPotential, a.idealCeiling);
          break;
      }
      return sortAsc ? -diff : diff;
    });
    return list;
  }, [filtered, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(v => !v);
    else { setSortKey(key); setSortAsc(false); }
  }

  function SortTh({ k, label }: { k: SortKey; label: string }) {
    const active = sortKey === k;
    return (
      <th className={`inv-th inv-th--sortable${active ? ' inv-th--active' : ''}`} onClick={() => toggleSort(k)}>
        {label}{active ? (sortAsc ? ' ↑' : ' ↓') : ''}
      </th>
    );
  }

  return (
    <div className="inventory-panel">
      <div className="inventory-header">
        <div className="inventory-title">
          <h2>Inventory vs. {profile.name}</h2>
          <span className="inv-count">{artifacts.length} artifacts</span>
          {skipped > 0 && <span className="inv-skipped">{skipped} skipped</span>}
        </div>
        <div className="inventory-summary">
          {(['S', 'A', 'B', 'C', 'D'] as const).map(g => (
            <span key={g} className="inv-grade-pill" style={{ color: GRADE_COLORS[g] }}>
              {g} <strong>{gradeCounts[g]}</strong>
            </span>
          ))}
        </div>
        <button className="modal-close" onClick={onClear} aria-label="Clear inventory">✕</button>
      </div>

      {warnings.length > 0 && (
        <div className="inv-warnings">
          <button className="inv-warnings-toggle" onClick={() => setShowWarnings(v => !v)}>
            ⚠ {warnings.length} import warning{warnings.length !== 1 ? 's' : ''} {showWarnings ? '▲' : '▼'}
          </button>
          {showWarnings && (
            <ul className="inv-warnings-list">
              {warnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          )}
        </div>
      )}

      <div className="inventory-filters">
        <select value={filterSlot} onChange={e => setFilterSlot(e.target.value as FilterSlot)}>
          <option value="all">All Slots</option>
          <option value="flower">Flower</option>
          <option value="feather">Feather</option>
          <option value="sands">Sands</option>
          <option value="goblet">Goblet</option>
          <option value="circlet">Circlet</option>
        </select>
        <select value={filterRec} onChange={e => setFilterRec(e.target.value as FilterRec)}>
          <option value="all">All Recommendations</option>
          <option value="keep">Keep</option>
          <option value="roll">Roll</option>
          <option value="fodder">Fodder</option>
        </select>
        {availableSets.length > 0 && (
          <select value={filterSet} onChange={e => setFilterSet(e.target.value as FilterSet)}>
            <option value="all">All Sets</option>
            {availableSets.map(s => (
              <option key={s} value={s}>{formatSetKey(s)}</option>
            ))}
          </select>
        )}
        <span className="inv-filter-count">{filtered.length} shown</span>
      </div>

      <div className="inventory-table-wrap">
        <table className="inventory-table">
          <thead>
            <tr>
              <SortTh k="slot" label="Slot" />
              <th className="inv-th">★</th>
              <SortTh k="level" label="Lvl" />
              <th className="inv-th">Main</th>
              <th className="inv-th">Substats</th>
              <SortTh k="grade" label="Grade" />
              <SortTh k="current" label="Current" />
              <SortTh k="potential" label="Potential" />
              <th className="inv-th">Rec</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(r => (
              <InventoryRow key={r.artifact.id} result={r} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InventoryRow({ result }: { result: EvaluationResult }) {
  const { artifact, grade, currentScore, maxPotential, idealCeiling, remainingRolls, recommendation, substats } = result;
  const currentPct = pct(currentScore, idealCeiling);
  const potentialPct = pct(maxPotential, idealCeiling);
  const isMaxed = remainingRolls === 0;

  return (
    <tr className="inv-row">
      <td className="inv-td">{SLOT_SHORT[artifact.slot]}</td>
      <td className="inv-td inv-rarity">{'★'.repeat(artifact.rarity)}</td>
      <td className="inv-td inv-level">+{artifact.level}</td>
      <td className="inv-td inv-main" title={MAIN_STAT_LABELS[artifact.mainStat]}>
        {MAIN_STAT_LABELS[artifact.mainStat]}
      </td>
      <td className="inv-td inv-substats">
        {substats.map(s => {
          const dec = DISPLAY_DECIMALS[s.stat];
          const suffix = IS_PERCENT[s.stat] ? '%' : '';
          return (
            <span key={s.stat} className={`inv-sub${s.weight > 0 ? ' inv-sub--weighted' : ''}`}>
              {SUB_LABELS[s.stat]} {s.value.toFixed(dec)}{suffix}
            </span>
          );
        })}
      </td>
      <td className="inv-td inv-grade-cell">
        <span className="inv-grade-badge" style={{ color: GRADE_COLORS[grade] }}>{grade}</span>
        {!isMaxed && result.currentGrade !== result.potentialGrade && (
          <span className="inv-grade-arrow" style={{ color: GRADE_COLORS[result.potentialGrade] }}>
            →{result.potentialGrade}
          </span>
        )}
      </td>
      <td className="inv-td inv-score">{currentPct.toFixed(0)}%</td>
      <td className="inv-td inv-score">{potentialPct.toFixed(0)}%</td>
      <td className="inv-td">
        <span className="inv-rec" style={{ color: REC_COLORS[recommendation] }}>
          {REC_LABELS[recommendation]}
        </span>
      </td>
    </tr>
  );
}
