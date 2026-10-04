import { coreBenchmarks, benchmarks } from '../data/benchmarks';
import {
  assignResearcher,
  assignedTotal,
  hireResearcher,
  researcherCap,
  researcherCost,
} from '../game/actions';
import { visibleBenchmarks } from '../game/scores';
import { researcherMult } from '../game/training';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { useGameStore } from '../store/gameStore';
import { formatNumber } from '../utils/format';
import { playSe } from '../audio/audio';

export function ResearcherPanel() {
  const { game, mods } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);

  if (!game.unlocks.includes('researchers')) {
    return <p className="muted">{ja.researchers.locked}</p>;
  }
  const cap = researcherCap(mods);
  const cost = researcherCost(game, mods);
  const full = game.researchers.hired >= cap;
  const free = game.researchers.hired - assignedTotal(game);
  const shown = visibleBenchmarks(mods);

  return (
    <div className="researchers">
      <p>
        🧑‍🔬 {ja.researchers.hired(game.researchers.hired, cap)} ・{' '}
        <span className={free > 0 ? 'highlight' : 'muted'}>{ja.researchers.free(free)}</span>
      </p>
      <button
        className="primary"
        disabled={full || game.resources.funds.lt(cost)}
        onClick={() => {
          act(hireResearcher);
          playSe('buy');
        }}
      >
        {full ? ja.researchers.full : `${ja.actions.hire}(💰${formatNumber(cost, fmt)})`}
      </button>
      <ul className="assign-list">
        {benchmarks
          .filter((b) => shown.includes(b))
          .map((b) => {
            const n = game.researchers.assigned[b.id] ?? 0;
            return (
              <li key={b.id}>
                <span>
                  {b.icon} {b.name}
                  {!coreBenchmarks.includes(b) && ' *'}
                </span>
                <span className="assign-controls">
                  <button
                    aria-label={`${b.name} の研究者を減らす`}
                    disabled={n <= 0}
                    onClick={() => act((s) => assignResearcher(s, b.id, -1))}
                  >
                    −
                  </button>
                  <output aria-label={`${b.name} の担当研究者`}>{n}</output>
                  <button
                    aria-label={`${b.name} の研究者を増やす`}
                    disabled={free <= 0}
                    onClick={() => act((s) => assignResearcher(s, b.id, 1))}
                  >
                    +
                  </button>
                  <small className="muted">×{researcherMult(game, b.id, mods).toFixed(2)}</small>
                </span>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
