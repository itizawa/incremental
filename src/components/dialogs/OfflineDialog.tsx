import { unlockById } from '../../data/unlocks';
import { ja } from '../../i18n/ja';
import { useFormat } from '../../store/derived';
import { useGameStore } from '../../store/gameStore';
import { formatDuration, formatNumber } from '../../utils/format';
import { Modal } from '../Modal';

export function OfflineDialog() {
  const summary = useGameStore((s) => s.offlineSummary);
  const dismiss = useGameStore((s) => s.dismissOffline);
  const fmt = useFormat();
  if (!summary) return null;
  return (
    <Modal
      title={`👋 ${ja.offline.title}`}
      onClose={dismiss}
      footer={
        <button className="primary" onClick={dismiss}>
          OK
        </button>
      }
    >
      <p>{ja.offline.away(formatDuration(summary.elapsedSeconds))}</p>
      {summary.capped && (
        <p className="muted small">{ja.offline.capped(formatDuration(summary.simulatedSeconds))}</p>
      )}
      <h3>{ja.offline.gained}</h3>
      <ul className="summary">
        <li>
          💾 {ja.resources.data} +{formatNumber(summary.gained.data, fmt)}
        </li>
        <li>
          ⚡ {ja.resources.compute} +{formatNumber(summary.gained.compute, fmt)}
        </li>
        <li>
          💰 {ja.resources.funds} +{formatNumber(summary.gained.funds, fmt)}
        </li>
        <li>🧪 {ja.offline.runs(summary.runs)}</li>
      </ul>
      {summary.unlocks.length > 0 && (
        <>
          <h3>{ja.offline.unlocks}</h3>
          <ul>
            {summary.unlocks.map((u) => (
              <li key={u}>🔓 {unlockById[u]?.name ?? u}</li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}
