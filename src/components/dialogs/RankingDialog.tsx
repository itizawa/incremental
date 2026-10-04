import { useEffect, useMemo, useState } from 'react';
import {
  loadRecords,
  personalBest,
  rankingMetric,
  resultCode,
  agiTimeMs,
} from '../../game/ranking';
import { GAME_VERSION } from '../../game/version';
import { ja } from '../../i18n/ja';
import { useGameStore } from '../../store/gameStore';
import { formatDuration } from '../../utils/format';
import {
  fetchTopScores,
  isOnlineRankingEnabled,
  submitScore,
  type RankingEntry,
} from '../../utils/rankingApi';
import { Modal } from '../Modal';

function safeStorage() {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function OnlineRanking({ code }: { code: string | null }) {
  const ranking = useGameStore((s) => s.settings.ranking);
  const setSettings = useGameStore((s) => s.setSettings);
  const metric = rankingMetric();
  const [scores, setScores] = useState<RankingEntry[] | null>(null);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchTopScores(GAME_VERSION, metric)
      .then((s) => !cancelled && setScores(s))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [metric]);

  const nickname = ranking.nickname.trim();
  const validName = nickname.length >= 1 && nickname.length <= 16;

  return (
    <section>
      <h3>{ja.ranking.online}</h3>
      {code && (
        <div className="ranking-submit">
          <label className="toggle">
            <input
              type="checkbox"
              checked={ranking.optIn}
              onChange={(e) => setSettings({ ranking: { ...ranking, optIn: e.target.checked } })}
            />
            {ja.ranking.optIn}
          </label>
          {ranking.optIn && (
            <>
              <label>
                {ja.ranking.nickname}
                <input
                  type="text"
                  maxLength={16}
                  value={ranking.nickname}
                  onChange={(e) =>
                    setSettings({ ranking: { ...ranking, nickname: e.target.value } })
                  }
                />
              </label>
              <button
                className="primary"
                disabled={!validName || busy || submitted}
                onClick={() => {
                  setBusy(true);
                  submitScore(nickname, code)
                    .then((r) => {
                      setSubmitted(true);
                      setMessage(ja.ranking.submitted(r.rank));
                      setError(false);
                      return fetchTopScores(GAME_VERSION, metric).then(setScores);
                    })
                    .catch((e: Error) => {
                      if (e.message === 'already submitted') setSubmitted(true);
                      setMessage(
                        ja.ranking.submitFailed(ja.ranking.errors[e.message] ?? e.message),
                      );
                    })
                    .finally(() => setBusy(false));
                }}
              >
                {ja.ranking.submit}
              </button>
              {message && (
                <p className="small" role="status">
                  {message}
                </p>
              )}
            </>
          )}
        </div>
      )}
      {error ? (
        <p className="muted">{ja.ranking.loadFailed}</p>
      ) : scores === null ? (
        <p className="muted">{ja.ranking.loading}</p>
      ) : scores.length === 0 ? (
        <p className="muted">{ja.ranking.empty}</p>
      ) : (
        <table className="stats-table">
          <thead>
            <tr>
              <th>{ja.ranking.rank}</th>
              <th>{ja.ranking.nickname.split('(')[0]}</th>
              <th>{ja.ranking.time}</th>
              <th>{ja.ranking.generation}</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((s, i) => (
              <tr key={`${s.nickname}-${s.createdAt}`}>
                <td>{i + 1}</td>
                <td>{s.nickname}</td>
                <td>{formatDuration(s.timeMs / 1000)}</td>
                <td>{s.generation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function RankingDialog() {
  const firstAgi = useGameStore((s) => s.game.persistent.firstAgi);
  const openDialog = useGameStore((s) => s.openDialog);
  const [copied, setCopied] = useState(false);
  const metric = rankingMetric();
  // firstAgi が変わったときだけ読み直す
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const records = useMemo(() => loadRecords(safeStorage()), [firstAgi?.achievedAt]);
  const best = personalBest(records, GAME_VERSION);
  const code = firstAgi ? resultCode(firstAgi) : null;

  return (
    <Modal title={`🏆 ${ja.ranking.title}`} onClose={() => openDialog(null)}>
      <p className="small muted">
        {metric === 'realTime' ? ja.ranking.metricRealTime : ja.ranking.metricActiveTime}
        <br />
        {ja.ranking.version(GAME_VERSION)}
      </p>
      <h3>{ja.ranking.yourTime}</h3>
      {firstAgi && code ? (
        <>
          <p className="big">
            {formatDuration(agiTimeMs(firstAgi) / 1000)}(第{firstAgi.generation}世代)
          </p>
          <label>
            {ja.ranking.resultCode}
            <textarea readOnly rows={2} value={code} />
          </label>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(code);
              setCopied(true);
            }}
          >
            {copied ? ja.settings.copied : ja.settings.copy}
          </button>
        </>
      ) : (
        <p className="muted">{ja.ranking.notYet}</p>
      )}

      {records.length > 0 && (
        <>
          <h3>{ja.ranking.personalBest}</h3>
          <p>{best ? formatDuration(best.t / 1000) : '-'}</p>
          <h3>{ja.ranking.history}</h3>
          <ul className="summary">
            {records.map((r) => (
              <li key={r.a}>
                {new Date(r.a).toLocaleString('ja-JP')} ・ {formatDuration(r.t / 1000)} ・ v{r.v} ・
                第{r.g}世代
              </li>
            ))}
          </ul>
          <p className="small muted">{ja.ranking.keptOnReset}</p>
        </>
      )}

      {isOnlineRankingEnabled() ? (
        <OnlineRanking code={code} />
      ) : (
        <p className="small muted">{ja.ranking.onlineDisabled}</p>
      )}
    </Modal>
  );
}
