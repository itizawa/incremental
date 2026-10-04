import { eventById } from '../../data/events';
import { resolveEvent } from '../../game/actions';
import { ja } from '../../i18n/ja';
import { useGameStore } from '../../store/gameStore';
import { Modal } from '../Modal';

export function EventDialog() {
  const pending = useGameStore((s) => s.game.pendingEvent);
  const act = useGameStore((s) => s.act);
  if (!pending) return null;
  const def = eventById[pending.id];
  if (!def) return null;
  return (
    <Modal title={`${def.icon} ${def.title}`}>
      <p className="muted small">{ja.event.title}</p>
      <p>{def.text}</p>
      <div className="choices">
        {def.choices.map((c, i) => (
          <button key={i} className="primary" onClick={() => act((s) => resolveEvent(s, i))}>
            {c.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
