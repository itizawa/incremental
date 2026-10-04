import { useEffect } from 'react';
import { ja } from '../i18n/ja';
import { useGameStore } from '../store/gameStore';

const DURATION_MS = 2500;

/** 世代交代の全画面演出。ゲーム状態は確定時に更新済みで、ここは見た目だけ */
export function PrestigeCelebration() {
  const celebration = useGameStore((s) => s.prestigeCelebration);
  const end = useGameStore((s) => s.endPrestigeCelebration);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(end, DURATION_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        end();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [celebration, end]);

  if (!celebration) return null;
  const t = ja.prestige.celebration;
  return (
    <div className="prestige-celebration" role="status" onClick={end}>
      <span className="visually-hidden">{t.announce(celebration.generation)}</span>
      <div className="pc-content" aria-hidden="true">
        <div className="pc-sun">🌅</div>
        <div className="pc-gen">{t.generation(celebration.generation)}</div>
        <div className="pc-gain">{t.gain(celebration.gain)}</div>
        <div className="pc-skip">{t.skip}</div>
      </div>
    </div>
  );
}
