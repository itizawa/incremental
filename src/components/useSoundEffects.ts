import { useEffect } from 'react';
import { playSe } from '../audio/audio';
import { useGameStore } from '../store/gameStore';

/** ゲーム内の出来事に合わせて SE を鳴らす */
export function useSoundEffects() {
  useEffect(() => {
    let lastLogId = useGameStore.getState().game.logSeq;
    let lastRuns = useGameStore.getState().game.stats.runs;
    let lastRunSe = 0;
    let hadEvent = useGameStore.getState().game.pendingEvent !== null;
    return useGameStore.subscribe((state) => {
      const game = state.game;
      if (game.logSeq !== lastLogId) {
        const fresh = game.log.filter((e) => e.id > lastLogId);
        lastLogId = game.logSeq;
        if (fresh.some((e) => e.kind === 'flame')) playSe('flame');
        else if (
          fresh.some((e) => e.kind === 'unlock' || e.kind === 'achievement' || e.kind === 'agi')
        )
          playSe('unlock');
      }
      const hasEvent = game.pendingEvent !== null;
      if (hasEvent && !hadEvent) playSe('event');
      hadEvent = hasEvent;
      if (game.stats.runs > lastRuns) {
        const now = Date.now();
        // 自動連続実行で鳴りすぎないように間引く
        if (now - lastRunSe > 3000) {
          playSe('runComplete');
          lastRunSe = now;
        }
      }
      lastRuns = game.stats.runs;
    });
  }, []);
}
