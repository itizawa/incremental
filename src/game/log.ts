import { balance } from '../data/balance';
import type { GameState, LogEntry } from './types';

/** ログに追加し、UI 通知(トースト)にも積む */
export function addLog(
  state: GameState,
  kind: LogEntry['kind'],
  text: string,
  notify = false,
): GameState {
  const entry: LogEntry = { id: state.logSeq + 1, time: state.lastUpdate, kind, text };
  const log = [entry, ...state.log].slice(0, balance.log.maxEntries);
  return {
    ...state,
    log,
    logSeq: entry.id,
    notifications: notify ? [...state.notifications, entry] : state.notifications,
  };
}
