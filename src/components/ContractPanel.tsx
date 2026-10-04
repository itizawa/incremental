import { contractById, contracts } from '../data/contracts';
import { benchmarkById } from '../data/benchmarks';
import {
  availableContracts,
  canAffordContract,
  contractReward,
  startContract,
  workOnContract,
} from '../game/contracts';
import { setAutomation } from '../game/actions';
import { isFeatureVisible } from '../game/tutorial';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { useGameStore } from '../store/gameStore';
import { formatNumber } from '../utils/format';
import { playSe } from '../audio/audio';

export function ContractPanel() {
  const { game, mods, scores, rates } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);
  if (!isFeatureVisible(game, 'contracts')) return null;

  const active = game.contract ? contractById[game.contract.id] : null;
  const progress = active && game.contract ? game.contract.elapsed / active.duration : 0;
  const remaining = active && game.contract ? active.duration - game.contract.elapsed : 0;
  const available = availableContracts(game, scores);
  const hasLocked = available.length < contracts.length;

  return (
    <section className="contracts" aria-labelledby="contracts-heading">
      <h3 id="contracts-heading">💼 {ja.contracts.title}</h3>
      <p className="muted small">{ja.contracts.intro}</p>
      <div className="contract-active">
        <div
          className="progress"
          role="progressbar"
          aria-label={ja.contracts.title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
          <span className="progress-label">
            {active
              ? ja.contracts.inProgress(
                  `${active.icon} ${active.name}`,
                  ja.training.seconds(remaining),
                )
              : ja.contracts.idle}
          </span>
        </div>
        <button
          className="primary"
          disabled={!active}
          title={ja.contracts.workHint}
          onClick={() => {
            act(workOnContract);
            playSe('click');
          }}
        >
          🔨 {ja.contracts.work}
        </button>
      </div>
      {mods.owned.has('autoContract') && (
        <label className="toggle">
          <input
            type="checkbox"
            checked={!game.disabledAutomation.autoContract}
            onChange={(e) => act((s) => setAutomation(s, 'autoContract', e.target.checked))}
          />
          {ja.automation.autoContract}
        </label>
      )}
      <ul className="item-list">
        {available.map((c) => {
          const reward = formatNumber(contractReward(c, mods, scores, rates), fmt);
          const bench = benchmarkById[c.bench];
          return (
            <li key={c.id} className="item">
              <button
                className="item-button"
                disabled={!!game.contract || !canAffordContract(game, c)}
                onClick={() => {
                  act((s) => startContract(s, c.id, scores));
                  playSe('buy');
                }}
                aria-label={`${c.name} を${ja.contracts.accept}(${ja.contracts.reward(reward)}、${ja.contracts.cost(formatNumber(c.dataCost, fmt), formatNumber(c.computeCost, fmt))}、${ja.contracts.duration(c.duration)})`}
              >
                <span className="item-icon" aria-hidden="true">
                  {c.icon}
                </span>
                <span className="item-main">
                  <span className="item-title">
                    {c.name} <small className="muted">{c.client}</small>
                  </span>
                  <span className="item-desc">{c.description}</span>
                  <span className="item-meta">
                    {ja.contracts.cost(
                      formatNumber(c.dataCost, fmt),
                      formatNumber(c.computeCost, fmt),
                    )}{' '}
                    ・ {ja.contracts.duration(c.duration)} ・{' '}
                    {ja.contracts.bench(bench.icon, bench.name)}
                  </span>
                </span>
                <span className="item-cost">{ja.contracts.reward(reward)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {hasLocked && <p className="muted small">{ja.contracts.nextLocked}</p>}
    </section>
  );
}
