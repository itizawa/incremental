import { alignmentInvestAmount, investAlignment } from '../game/actions';
import { flameMultiplier } from '../game/events';
import { visibleBenchmarks } from '../game/scores';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { useGameStore } from '../store/gameStore';
import { formatNumber } from '../utils/format';

export function BenchmarkList() {
  const { game, mods, scores } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);
  const canInvest = game.unlocks.includes('alignment');
  const showAssigned = game.unlocks.includes('researchers');

  return (
    <section aria-labelledby="bench-heading">
      <h3 id="bench-heading">{ja.sections.benchmarks}</h3>
      <ul className="benchmarks">
        {visibleBenchmarks(mods).map((b) => {
          const score = scores[b.id];
          const beatTop = score >= b.humanTop;
          return (
            <li key={b.id} className={`bench${beatTop ? ' bench-top' : ''}`}>
              <div className="bench-head">
                <span>
                  <span aria-hidden="true">{b.icon}</span> {b.name}
                  {b.optional && <span className="tag">bonus</span>}
                </span>
                <strong>{score.toFixed(1)}%</strong>
              </div>
              <div
                className="bench-bar"
                role="meter"
                aria-label={b.name}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(score.toFixed(1))}
              >
                <div className="bench-fill" style={{ width: `${score}%` }} />
                <div
                  className="bench-line avg"
                  style={{ left: `${b.humanAverage}%` }}
                  title={`${ja.benchmarks.humanAverage} ${b.humanAverage}%`}
                />
                <div
                  className="bench-line top"
                  style={{ left: `${b.humanTop}%` }}
                  title={`${ja.benchmarks.humanTop} ${b.humanTop}%`}
                />
              </div>
              <div className="bench-meta small muted">
                {ja.benchmarks.factor}: {b.factorLabel} ・ {ja.benchmarks.humanAverage}{' '}
                {b.humanAverage}% / {ja.benchmarks.humanTop} {b.humanTop}%
                {showAssigned &&
                  ` ・ ${ja.benchmarks.assigned} ${game.researchers.assigned[b.id] ?? 0}`}
              </div>
              {b.id === 'safety' && canInvest && (
                <div className="alignment">
                  <button
                    onClick={() => act(investAlignment)}
                    disabled={alignmentInvestAmount(game).lte(0)}
                    title={ja.alignment.help}
                  >
                    🦺 {ja.actions.invest}(💰{formatNumber(alignmentInvestAmount(game), fmt)})
                  </button>
                  <small className="muted">
                    {ja.alignment.spent} 💰{formatNumber(game.alignmentSpent, fmt)} ・{' '}
                    {ja.alignment.flameRisk} ×{flameMultiplier(score, mods).toFixed(2)}
                  </small>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="legend small muted">
        <span className="legend-line avg" /> {ja.benchmarks.humanAverage}{' '}
        <span className="legend-line top" /> {ja.benchmarks.humanTop}
      </p>
    </section>
  );
}
