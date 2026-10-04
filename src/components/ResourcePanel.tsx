import { useState } from 'react';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { formatNumber } from '../utils/format';
import { GeneratorList } from './GeneratorList';
import { ResearcherPanel } from './ResearcherPanel';
import { UpgradeList } from './UpgradeList';
import { visibleUpgrades } from '../game/actions';

type Tab = 'generators' | 'upgrades' | 'researchers';

export function ResourcePanel() {
  const { game, rates } = useDerived();
  const fmt = useFormat();
  const [tab, setTab] = useState<Tab>('generators');
  const affordableUpgrades = visibleUpgrades(game).filter((u) =>
    game.resources[u.costResource].gte(u.cost),
  ).length;

  const rows = [
    {
      key: 'data',
      icon: '💾',
      label: ja.resources.data,
      value: game.resources.data,
      rate: rates.data,
    },
    {
      key: 'compute',
      icon: '⚡',
      label: ja.resources.compute,
      value: game.resources.compute,
      rate: rates.compute,
    },
    {
      key: 'funds',
      icon: '💰',
      label: ja.resources.funds,
      value: game.resources.funds,
      rate: rates.funds,
    },
  ] as const;

  return (
    <>
      <h2 className="visually-hidden">{ja.panels.resources}</h2>
      <dl className="resources">
        {rows.map((r) => (
          <div key={r.key} className="resource-row">
            <dt>
              <span aria-hidden="true">{r.icon}</span> {r.label}
            </dt>
            <dd>
              <strong>{formatNumber(r.value, fmt)}</strong>
              <small>
                +{formatNumber(r.rate, fmt)}
                {ja.resources.perSecond}
              </small>
            </dd>
          </div>
        ))}
        {game.persistent.insight.gt(0) || game.persistent.generation > 1 ? (
          <div className="resource-row">
            <dt>
              <span aria-hidden="true">💡</span> {ja.resources.insight}
            </dt>
            <dd>
              <strong>{formatNumber(game.persistent.insight, fmt)}</strong>
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="tabs" role="tablist">
        {(['generators', 'upgrades', 'researchers'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'active' : ''}
            onClick={() => setTab(t)}
          >
            {ja.tabs[t]}
            {t === 'upgrades' && affordableUpgrades > 0 && (
              <span className="badge">{affordableUpgrades}</span>
            )}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'generators' && <GeneratorList />}
        {tab === 'upgrades' && <UpgradeList />}
        {tab === 'researchers' && <ResearcherPanel />}
      </div>
    </>
  );
}
