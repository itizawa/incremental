import { generators } from '../data/generators';
import {
  buyGenerator,
  generatorCost,
  generatorCostBulk,
  generatorProduction,
  isGeneratorUnlocked,
  maxAffordable,
} from '../game/economy';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { useGameStore } from '../store/gameStore';
import type { BuyAmount } from '../store/settings';
import { formatNumber } from '../utils/format';
import { playSe } from '../audio/audio';
import { isFeatureVisible } from '../game/tutorial';

export function GeneratorList() {
  const { game, mods, scores } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);
  const showBuyAmount = isFeatureVisible(game, 'buyAmount');
  const savedBuyAmount = useGameStore((s) => s.settings.buyAmount);
  const buyAmount: BuyAmount = showBuyAmount ? savedBuyAmount : 1;
  const setSettings = useGameStore((s) => s.setSettings);
  const visible = generators.filter((g) => isGeneratorUnlocked(game, g));
  const nextLocked = generators.find((g) => !isGeneratorUnlocked(game, g));

  return (
    <div>
      {showBuyAmount && (
        <div className="buy-amount" role="group" aria-label={ja.generators.buyAmount}>
          {([1, 10, 'max'] as BuyAmount[]).map((a) => (
            <button
              key={String(a)}
              aria-pressed={buyAmount === a}
              onClick={() => setSettings({ buyAmount: a })}
            >
              {a === 'max' ? ja.actions.buyMax : `×${a}`}
            </button>
          ))}
        </div>
      )}
      <ul className="item-list">
        {visible.map((g) => {
          const owned = game.generators[g.id] ?? 0;
          const n =
            buyAmount === 'max'
              ? Math.max(1, maxAffordable(g, owned, game.resources.funds, mods))
              : buyAmount;
          const cost =
            n === 1 ? generatorCost(g, owned, mods) : generatorCostBulk(g, owned, n, mods);
          const affordable = game.resources.funds.gte(cost);
          const perUnit = g.produces ? generatorProduction(g, 1, mods, scores) : 0;
          const resourceName = g.produces ? ja.resources[g.produces] : '';
          return (
            <li key={g.id} className="item">
              <button
                className="item-button"
                disabled={!affordable}
                onClick={() => {
                  act((s) => buyGenerator(s, g.id, mods, buyAmount));
                  playSe('buy');
                }}
                aria-label={`${g.name} を${n}台購入(${ja.common.cost} ${formatNumber(cost, fmt)} ${ja.resources.funds})`}
              >
                <span className="item-icon" aria-hidden="true">
                  {g.icon}
                </span>
                <span className="item-main">
                  <span className="item-title">
                    {g.name} <small className="muted">{ja.common.owned(owned)}</small>
                  </span>
                  <span className="item-desc">{g.description}</span>
                  <span className="item-meta">
                    {g.produces
                      ? ja.generators.produces(formatNumber(perUnit, fmt), resourceName)
                      : ja.generators.special}
                  </span>
                </span>
                <span className="item-cost">
                  {n > 1 && <small>×{n}</small>}
                  💰{formatNumber(cost, fmt)}
                </span>
              </button>
            </li>
          );
        })}
        {nextLocked && (
          <li className="item locked" aria-label={ja.common.locked}>
            <span className="item-icon" aria-hidden="true">
              🔒
            </span>
            <span className="muted">{ja.common.locked}</span>
          </li>
        )}
      </ul>
    </div>
  );
}
