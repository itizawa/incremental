import { buyUpgrade, visibleUpgrades } from '../game/actions';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { useGameStore } from '../store/gameStore';
import { formatNumber } from '../utils/format';
import { playSe } from '../audio/audio';

const ICON = { funds: '💰', data: '💾', compute: '⚡' } as const;

export function UpgradeList() {
  const { game } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);
  const list = [...visibleUpgrades(game)].sort((a, b) => a.cost - b.cost);

  if (list.length === 0) return <p className="muted">{ja.upgrades.none}</p>;

  return (
    <ul className="item-list">
      {list.map((u) => {
        const affordable = game.resources[u.costResource].gte(u.cost);
        return (
          <li key={u.id} className="item">
            <button
              className="item-button"
              disabled={!affordable}
              onClick={() => {
                act((s) => buyUpgrade(s, u.id));
                playSe('buy');
              }}
            >
              <span className="item-main">
                <span className="item-title">
                  {u.name}
                  {u.exclusiveGroup && (
                    <span className="tag" title={ja.upgrades.exclusiveHint}>
                      {ja.upgrades.exclusive}
                    </span>
                  )}
                </span>
                <span className="item-desc">{u.description}</span>
              </span>
              <span className="item-cost">
                {ICON[u.costResource]}
                {formatNumber(u.cost, fmt)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
