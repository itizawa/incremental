import { balance } from '../../data/balance';
import { achievements } from '../../data/achievements';
import { coreBenchmarks } from '../../data/benchmarks';
import { ja } from '../../i18n/ja';
import { useDerived, useFormat } from '../../store/derived';
import { useGameStore } from '../../store/gameStore';
import { formatDuration, formatNumber } from '../../utils/format';
import { Modal } from '../Modal';

function useClose() {
  const openDialog = useGameStore((s) => s.openDialog);
  return () => openDialog(null);
}

export function StatsDialog() {
  const { game } = useDerived();
  const fmt = useFormat();
  const close = useClose();
  const p = game.persistent;
  const l = p.lifetime;
  const st = game.stats;
  const rows: [string, string, string][] = [
    [ja.stats.clicks, String(st.clicks), String(l.clicks)],
    [ja.stats.runs, String(st.runs), String(l.runs)],
    [ja.stats.failedRuns, String(st.failedRuns), String(l.failedRuns)],
    [ja.stats.flames, String(st.flames), String(l.flames)],
    [ja.stats.events, String(st.events), String(l.events)],
    [ja.stats.contracts, String(st.contracts), String(l.contracts)],
    [ja.stats.dataEarned, formatNumber(st.dataEarned, fmt), formatNumber(l.dataEarned, fmt)],
    [
      ja.stats.computeEarned,
      formatNumber(st.computeEarned, fmt),
      formatNumber(l.computeEarned, fmt),
    ],
    [ja.stats.fundsEarned, formatNumber(st.fundsEarned, fmt), formatNumber(l.fundsEarned, fmt)],
  ];
  return (
    <Modal title={`📊 ${ja.stats.title}`} onClose={close}>
      <table className="stats-table">
        <thead>
          <tr>
            <th />
            <th>{ja.stats.current}</th>
            <th>{ja.stats.lifetime}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cur, life]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{cur}</td>
              <td>{life}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="stats-list">
        <dt>{ja.stats.generation}</dt>
        <dd>{p.generation}</dd>
        <dt>{ja.stats.totalInsight}</dt>
        <dd>{formatNumber(p.totalInsight, fmt)}</dd>
        <dt>{ja.stats.genTime}</dt>
        <dd>{formatDuration(st.genTime)}</dd>
        <dt>{ja.stats.activeTime}</dt>
        <dd>{formatDuration(p.activeTimeMs / 1000)}</dd>
        <dt>{ja.stats.realTime}</dt>
        <dd>{formatDuration((game.lastUpdate - p.firstLaunchAt) / 1000)}</dd>
        <dt>{ja.stats.firstAgi}</dt>
        <dd>
          {p.firstAgi
            ? `${formatDuration(p.firstAgi.realTimeMs / 1000)}(第${p.firstAgi.generation}世代)`
            : ja.stats.notYet}
        </dd>
      </dl>
      <h3>{ja.stats.bestScores}</h3>
      <ul className="summary">
        {coreBenchmarks.map((b) => (
          <li key={b.id}>
            {b.icon} {b.name}: {(l.bestScores[b.id] ?? 0).toFixed(1)}%
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export function AchievementsDialog() {
  const unlocked = useGameStore((s) => s.game.persistent.achievements);
  const close = useClose();
  const bonus = Math.round(unlocked.length * balance.achievements.bonusPerAchievement * 100);
  return (
    <Modal title={`🏅 ${ja.achievementsDialog.title}`} onClose={close} wide>
      <p>{ja.achievementsDialog.progress(unlocked.length, achievements.length, bonus)}</p>
      <ul className="achievements">
        {achievements.map((a) => {
          const got = unlocked.includes(a.id);
          return (
            <li key={a.id} className={got ? 'got' : 'not-yet'}>
              <span className="ach-icon" aria-hidden="true">
                {got ? a.icon : '❔'}
              </span>
              <span>
                <strong>{got ? a.name : ja.achievementsDialog.hidden}</strong>
                <br />
                <small>{a.description}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

export function HelpDialog() {
  const close = useClose();
  return (
    <Modal title={`❓ ${ja.help.title}`} onClose={close}>
      <ol className="help-steps">
        {ja.help.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h3>{ja.help.shortcuts}</h3>
      <table className="stats-table">
        <tbody>
          {ja.help.keys.map(([k, d]) => (
            <tr key={k}>
              <th scope="row">
                <kbd>{k}</kbd>
              </th>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}

export function EndingDialog() {
  const show = useGameStore((s) => s.showEnding);
  const dismiss = useGameStore((s) => s.dismissEnding);
  const firstAgi = useGameStore((s) => s.game.persistent.firstAgi);
  if (!show) return null;
  return (
    <Modal title={`🤖 ${ja.ending.title}`} onClose={dismiss}>
      <div className="ending">
        <div className="ending-art" aria-hidden="true">
          🎉🤖🎉
        </div>
        <p>{ja.ending.body}</p>
        {firstAgi && (
          <p className="big">{ja.ending.time(formatDuration(firstAgi.realTimeMs / 1000))}</p>
        )}
        <p>{ja.ending.endless}</p>
        <button className="primary" onClick={dismiss}>
          {ja.ending.continue}
        </button>
      </div>
    </Modal>
  );
}
