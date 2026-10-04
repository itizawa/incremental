import { useState } from 'react';
import { balance } from '../../data/balance';
import { benchmarkById } from '../../data/benchmarks';
import { insightTree, treeNodeById } from '../../data/insightTree';
import {
  buyTreeNode,
  canBuyTreeNode,
  canPrestige,
  insightGain,
  prestige,
} from '../../game/prestige';
import { ja } from '../../i18n/ja';
import { useDerived, useFormat } from '../../store/derived';
import { useGameStore } from '../../store/gameStore';
import { formatNumber } from '../../utils/format';
import { Modal } from '../Modal';
import { playSe } from '../../audio/audio';

export function PrestigeDialog() {
  const { game, mods, scores } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);
  const openDialog = useGameStore((s) => s.openDialog);
  const startCelebration = useGameStore((s) => s.startPrestigeCelebration);
  const close = () => openDialog(null);
  const [confirming, setConfirming] = useState(false);
  const available = canPrestige(scores);
  const gain = insightGain(game, scores, mods);
  const gen = game.persistent.generation;
  const columns = [0, 1, 2, 3];

  return (
    <Modal title={`🌅 ${ja.prestige.title}`} onClose={close} wide>
      <section className="prestige-summary">
        {available ? (
          <>
            <p className="big">💡 {ja.prestige.gain(gain)}</p>
            <p className="small">{ja.prestige.lose}</p>
            <p className="small">{ja.prestige.keep}</p>
            <p className="small muted">
              {ja.prestige.nextDifficulty(gen + 1, balance.prestige.difficultyGrowth ** gen)}
            </p>
            {confirming ? (
              <div className="choices">
                <button
                  className="danger"
                  onClick={() => {
                    act(prestige);
                    playSe('unlock');
                    playSe('prestige');
                    startCelebration(gen + 1, gain);
                  }}
                >
                  {ja.prestige.confirm}
                </button>
                <button onClick={() => setConfirming(false)}>{ja.actions.cancel}</button>
              </div>
            ) : (
              <button className="primary" onClick={() => setConfirming(true)}>
                {ja.prestige.confirm}…
              </button>
            )}
          </>
        ) : (
          <p>
            {ja.prestige.locked(
              benchmarkById[balance.prestige.requiredBench].name,
              balance.prestige.requiredScore,
            )}
          </p>
        )}
        <p className="small muted">
          {ja.prestige.insightBonus(
            Math.round(
              game.persistent.totalInsight.toNumber() * balance.insight.runGainPerInsight * 100,
            ),
          )}
        </p>
      </section>

      <h3>
        {ja.prestige.treeTitle} ・ {ja.prestige.insight(formatNumber(game.persistent.insight, fmt))}
      </h3>
      <div className="tree">
        {columns.map((col) => (
          <ul key={col} className="tree-column">
            {insightTree
              .filter((n) => n.column === col)
              .map((n) => {
                const owned = game.persistent.tree.includes(n.id);
                const buyable = canBuyTreeNode(game, n.id);
                return (
                  <li key={n.id} className={`tree-node${owned ? ' owned' : ''}`}>
                    <div className="tree-title">
                      <span aria-hidden="true">{n.icon}</span> {n.name}
                    </div>
                    <div className="small">{n.description}</div>
                    {n.requires.length > 0 && (
                      <div className="small muted">
                        {ja.prestige.requires}:{' '}
                        {n.requires.map((r) => treeNodeById[r]?.name).join('、')}
                      </div>
                    )}
                    {owned ? (
                      <span className="tag">{ja.prestige.owned}</span>
                    ) : (
                      <button
                        disabled={!buyable}
                        onClick={() => {
                          act((s) => buyTreeNode(s, n.id));
                          playSe('buy');
                        }}
                      >
                        {ja.prestige.buy(n.cost)}
                      </button>
                    )}
                  </li>
                );
              })}
          </ul>
        ))}
      </div>
    </Modal>
  );
}
