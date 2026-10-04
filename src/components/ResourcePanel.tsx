import { useState } from 'react';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { formatNumber } from '../utils/format';
import { GeneratorList } from './GeneratorList';
import { ResearcherPanel } from './ResearcherPanel';
import { UpgradeList } from './UpgradeList';
import { visibleUpgrades } from '../game/actions';
import { isFeatureVisible } from '../game/tutorial';

type Tab = 'generators' | 'upgrades' | 'researchers';

export function ResourcePanel() {
  const { game, rates } = useDerived();
  const fmt = useFormat();
  const [tab, setTab] = useState<Tab>('generators');
  const affordableUpgrades = visibleUpgrades(game).filter((u) =>
    game.resources[u.costResource].gte(u.cost),
  ).length;

  const tabs = (['generators', 'upgrades', 'researchers'] as const).filter((t) =>
    t === 'researchers'
      ? game.unlocks.includes('researchers') || game.persistent.generation > 1
      : isFeatureVisible(game, t),
  );
  const activeTab = tabs.includes(tab) ? tab : tabs[0];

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
  const visibleRows = rows.filter((r) => r.key === 'data' || isFeatureVisible(game, r.key));

  return (
    <>
      <h2 className="visually-hidden">{ja.panels.resources}</h2>
      <dl className="resources">
        {visibleRows.map((r) => (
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
      {activeTab && (
        <>
          <div className="tabs" role="tablist">
            {tabs.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={activeTab === t}
                className={activeTab === t ? 'active' : ''}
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
            {activeTab === 'generators' && <GeneratorList />}
            {activeTab === 'upgrades' && <UpgradeList />}
            {activeTab === 'researchers' && <ResearcherPanel />}
          </div>
        </>
      )}
    </>
  );
}
