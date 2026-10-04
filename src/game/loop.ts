import { balance } from '../data/balance';
import { advance } from './offline';
import { tick } from './tick';
import type { GameState } from './types';

export interface LoopHandlers {
  getState: () => GameState;
  setState: (state: GameState) => void;
  now?: () => number;
}

/**
 * 固定タイムステップ+経過時間補正のゲームループ。
 * バックグラウンドタブでタイマーが間引かれても、実時間ぶんだけ進める。
 */
export function createGameLoop({ getState, setState, now = () => Date.now() }: LoopHandlers) {
  let timer: ReturnType<typeof setInterval> | null = null;
  let last = now();
  let accumulator = 0;

  function step() {
    const t = now();
    const elapsed = Math.max(0, (t - last) / 1000);
    last = t;
    if (elapsed > balance.catchUpThresholdSeconds) {
      // 長時間止まっていた → 粗いステップでまとめて進める
      setState(advance(getState(), elapsed));
      accumulator = 0;
      return;
    }
    accumulator += elapsed;
    let state = getState();
    let steps = 0;
    while (accumulator >= balance.tickSeconds && steps < 100) {
      state = tick(state, balance.tickSeconds);
      accumulator -= balance.tickSeconds;
      steps++;
    }
    if (steps > 0) setState(state);
  }

  return {
    start() {
      if (timer) return;
      last = now();
      accumulator = 0;
      timer = setInterval(step, balance.tickSeconds * 1000);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
    /** テスト用 */
    step,
  };
}
