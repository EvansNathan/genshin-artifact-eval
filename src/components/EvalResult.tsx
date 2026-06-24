import type { EvaluationResult } from '../types/evaluation';
import { SUBSTAT_LABELS, IS_PERCENT, DISPLAY_DECIMALS } from '../data/substats';

interface Props {
  result: EvaluationResult;
}

const GRADE_COLORS: Record<string, string> = {
  S: '#ffd700',
  A: '#c084fc',
  B: '#60a5fa',
  C: '#4ade80',
  D: '#94a3b8',
};

const RECOMMENDATION_LABELS: Record<string, string> = {
  keep:   'Keep',
  roll:   'Roll It',
  fodder: 'Fodder',
};

const RECOMMENDATION_COLORS: Record<string, string> = {
  keep:   '#4ade80',
  roll:   '#60a5fa',
  fodder: '#f87171',
};

const MAIN_STAT_LABELS: Record<string, string> = {
  ideal:      'Ideal',
  acceptable: 'Acceptable',
  poor:       'Poor',
};

function pct(value: number, ceiling: number) {
  return ceiling > 0 ? Math.min(100, (value / ceiling) * 100) : 0;
}

export default function EvalResult({ result }: Props) {
  const {
    substats,
    currentScore,
    maxPotential,
    artifactCeiling,
    idealCeiling,
    remainingRolls,
    mainStatRating,
    grade,
    currentGrade,
    potentialGrade,
    recommendation,
    profile,
  } = result;

  const isMaxed = remainingRolls === 0;

  return (
    <div className="eval-result">
      <div className="eval-header">
        <div className="grade-badge" style={{ color: GRADE_COLORS[grade] }}>
          {grade}
        </div>
        <div className="eval-summary">
          <div className="profile-name">vs. {profile.name}</div>
          <div
            className="recommendation"
            style={{ color: RECOMMENDATION_COLORS[recommendation] }}
          >
            {RECOMMENDATION_LABELS[recommendation]}
          </div>
          <div className="main-stat-rating">
            Main stat: <span className={`rating-${mainStatRating}`}>
              {MAIN_STAT_LABELS[mainStatRating]}
            </span>
          </div>
          {!isMaxed && (
            <div className="grade-breakdown">
              Now: <span style={{ color: GRADE_COLORS[currentGrade] }}>{currentGrade}</span>
              {' → '}
              Best: <span style={{ color: GRADE_COLORS[potentialGrade] }}>{potentialGrade}</span>
            </div>
          )}
        </div>
      </div>

      <div className="score-bars">
        <div className="score-row">
          <span className="score-label">Current</span>
          <div className="bar-track">
            <div className="bar-fill current" style={{ width: `${pct(currentScore, idealCeiling)}%` }} />
          </div>
          <span className="score-value">
            {currentScore.toFixed(0)}
            <span className="score-pct"> ({pct(currentScore, idealCeiling).toFixed(0)}%)</span>
          </span>
        </div>

        {!isMaxed && (
          <>
            <div className="score-row">
              <span className="score-label">Max Potential</span>
              <div className="bar-track">
                <div className="bar-fill potential" style={{ width: `${pct(maxPotential, idealCeiling)}%` }} />
              </div>
              <span className="score-value">
                {maxPotential.toFixed(0)}
                <span className="score-pct"> ({pct(maxPotential, idealCeiling).toFixed(0)}%)</span>
              </span>
            </div>
            <div className="score-row">
              <span className="score-label">Stat Ceiling</span>
              <div className="bar-track">
                <div className="bar-fill ceiling" style={{ width: `${pct(artifactCeiling, idealCeiling)}%` }} />
              </div>
              <span className="score-value">
                {artifactCeiling.toFixed(0)}
                <span className="score-pct"> ({pct(artifactCeiling, idealCeiling).toFixed(0)}%)</span>
              </span>
            </div>
          </>
        )}

        <div className="score-meta">
          {remainingRolls} upgrade{remainingRolls !== 1 ? 's' : ''} remaining
          {' · '}
          Ideal ceiling: {idealCeiling.toFixed(0)}
        </div>
      </div>

      <div className="substat-breakdown">
        <h3>Substat Breakdown</h3>
        {substats
          .slice()
          .sort((a, b) => b.weightedScore - a.weightedScore)
          .map(s => {
            const dec = DISPLAY_DECIMALS[s.stat];
            const suffix = IS_PERCENT[s.stat] ? '%' : '';
            return (
              <div key={s.stat} className="substat-block">
                <div className="substat-line">
                  <span className="substat-name">{SUBSTAT_LABELS[s.stat]}</span>
                  <span className="substat-value">
                    {s.value.toFixed(dec)}{suffix}
                  </span>
                  <div className="substat-bar-track">
                    <div
                      className="substat-bar-fill"
                      style={{
                        width: `${Math.min(100, s.rollValue)}%`,
                        opacity: s.weight > 0 ? 1 : 0.3,
                      }}
                    />
                  </div>
                  <span className="substat-rv">{s.rollValue.toFixed(0)} RV</span>
                  <span className="substat-weight" title="Build weight">
                    ×{s.weight.toFixed(1)}
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
