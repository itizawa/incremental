import { balance } from '../data/balance';
import { Decimal } from './decimal';
import { computeModifiers } from './modifiers';
import { tick, type TickOptions } from './tick';
import type { GameState } from './types';

export interface OfflineSummary {
  /** 実際に経過した秒数 */
  elapsedSeconds: number;
  /** 計算に使った秒数(上限で切り詰め後) */
  simulatedSeconds: number;
  capped: boolean;
  gained: { data: Decimal; compute: Decimal; funds: Decimal };
  runs: number;
  unlocks: string[];
}

export function offlineCapSeconds(state: GameState): number {
  const mods = computeModifiers(state);
  const hours = Math.min(
    balance.offline.maxCapHours,
    balance.offline.baseCapHours + mods.offlineHours,
  );
  return hours * 3600;
}

/**
 * seconds 秒ぶん進める。短い経過は固定タイムステップ、長い経過は
 * 最大 maxSteps 回の粗いステップで近似する。
 */
export function advance(
  state: GameState,
  seconds: number,
  options: TickOptions = {},
  maxSteps: number = balance.offline.maxSteps,
): GameState {
  if (seconds <= 0) return state;
  const step = Math.max(balance.tickSeconds, seconds / maxSteps);
  let next = state;
  let remaining = seconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    next = tick(next, dt, options);
    remaining -= dt;
  }
  return next;
}

/** 前回保存時刻からの差分を上限つきで計算する */
export function simulateOffline(
  state: GameState,
  now: number,
): { state: GameState; summary: OfflineSummary } {
  const elapsedSeconds = Math.max(0, (now - state.lastUpdate) / 1000);
  const cap = offlineCapSeconds(state);
  const simulatedSeconds = Math.min(elapsedSeconds, cap);
  const before = state;
  let next = advance(state, simulatedSeconds, { offline: true });
  // 上限を超えた分は時間だけ進める
  next = { ...next, lastUpdate: now };
  const summary: OfflineSummary = {
    elapsedSeconds,
    simulatedSeconds,
    capped: elapsedSeconds > cap,
    gained: {
      data: next.stats.dataEarned.sub(before.stats.dataEarned),
      compute: next.stats.computeEarned.sub(before.stats.computeEarned),
      funds: next.stats.fundsEarned.sub(before.stats.fundsEarned),
    },
    runs: next.stats.runs - before.stats.runs,
    unlocks: next.unlocks.filter((u) => !before.unlocks.includes(u)),
  };
  return { state: next, summary };
}
