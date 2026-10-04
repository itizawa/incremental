import { create } from 'zustand';
import { createGameLoop } from '../game/loop';
import { simulateOffline, type OfflineSummary } from '../game/offline';
import {
  clearStorage,
  exportSave,
  importSave,
  loadFromStorage,
  saveToStorage,
  type StorageLike,
} from '../game/save';
import { addRecord } from '../game/ranking';
import { createInitialState } from '../game/state';
import type { GameState, LogEntry } from '../game/types';
import { loadSettings, saveSettings, type Settings } from './settings';

export type DialogId =
  'settings' | 'stats' | 'achievements' | 'help' | 'prestige' | 'ranking' | null;

export interface GameStore {
  game: GameState;
  settings: Settings;
  offlineSummary: OfflineSummary | null;
  dialog: DialogId;
  toasts: LogEntry[];
  /** 起動時にセーブが壊れていてバックアップから復旧した */
  recovered: boolean;
  /** AGI 到達演出を表示中 */
  showEnding: boolean;
  /** 世代交代の演出を表示中(演出は見た目のみ) */
  prestigeCelebration: { generation: number; gain: number } | null;
  /** 純粋関数でゲーム状態を更新する */
  act: (fn: (s: GameState) => GameState) => void;
  setSettings: (patch: Partial<Settings>) => void;
  openDialog: (d: DialogId) => void;
  dismissOffline: () => void;
  dismissToast: (id: number) => void;
  dismissEnding: () => void;
  startPrestigeCelebration: (generation: number, gain: number) => void;
  endPrestigeCelebration: () => void;
  save: () => void;
  exportString: () => string;
  importString: (text: string) => boolean;
  resetAll: () => void;
}

function storage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** 通知をトーストへ移し、AGI 到達なら演出を出す */
function absorbNotifications(game: GameState, toasts: LogEntry[]) {
  if (game.notifications.length === 0) return { game, toasts, agi: false };
  const agi = game.notifications.some((n) => n.kind === 'agi');
  return {
    game: { ...game, notifications: [] },
    toasts: [...toasts, ...game.notifications].slice(-5),
    agi,
  };
}

function boot(now: number) {
  const store = storage();
  const loaded = store ? loadFromStorage(store) : { state: null, recovered: false };
  if (!loaded.state) {
    return { game: createInitialState(now), summary: null, recovered: loaded.recovered };
  }
  const { state, summary } = simulateOffline(loaded.state, now);
  // 1分未満の不在はダイアログを出さない
  return {
    game: state,
    summary: summary.elapsedSeconds >= 60 ? summary : null,
    recovered: loaded.recovered,
  };
}

export const useGameStore = create<GameStore>((set, get) => {
  const settings = loadSettings(storage());
  const booted = boot(Date.now());
  const absorbed = absorbNotifications(booted.game, []);
  const bootAgi = absorbed.game.persistent.firstAgi;
  if (absorbed.agi && bootAgi) addRecord(storage(), bootAgi);
  return {
    game: absorbed.game,
    settings,
    offlineSummary: settings.offlineNotify ? booted.summary : null,
    dialog: null,
    toasts: [],
    prestigeCelebration: null,
    recovered: booted.recovered,
    showEnding: absorbed.agi && bootAgi?.generation === absorbed.game.persistent.generation,
    act: (fn) =>
      set((s) => {
        const a = absorbNotifications(fn(s.game), s.toasts);
        const firstAgi = a.game.persistent.firstAgi;
        const newAgi = a.agi && firstAgi && firstAgi.generation === a.game.persistent.generation;
        if (a.agi && firstAgi) addRecord(storage(), firstAgi);
        return { game: a.game, toasts: a.toasts, showEnding: s.showEnding || !!newAgi };
      }),
    setSettings: (patch) =>
      set((s) => {
        const next = { ...s.settings, ...patch };
        saveSettings(storage(), next);
        return { settings: next };
      }),
    openDialog: (dialog) => set({ dialog }),
    startPrestigeCelebration: (generation, gain) =>
      set({ prestigeCelebration: { generation, gain }, dialog: null }),
    endPrestigeCelebration: () => set({ prestigeCelebration: null }),
    dismissOffline: () => set({ offlineSummary: null }),
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    dismissEnding: () => set({ showEnding: false }),
    save: () => {
      const store = storage();
      if (store) saveToStorage(store, get().game);
    },
    exportString: () => exportSave(get().game),
    importString: (text) => {
      try {
        const game = importSave(text);
        const { state } = simulateOffline(game, Date.now());
        set({ game: { ...state, notifications: [] }, offlineSummary: null });
        get().save();
        return true;
      } catch {
        return false;
      }
    },
    resetAll: () => {
      const store = storage();
      if (store) clearStorage(store);
      set({ game: createInitialState(Date.now()), offlineSummary: null, toasts: [], dialog: null });
    },
  };
});

const AUTOSAVE_MS = 30_000;

/** ゲームループと自動保存を開始する。戻り値で停止 */
export function startGame(): () => void {
  const loop = createGameLoop({
    getState: () => useGameStore.getState().game,
    setState: (game) => useGameStore.getState().act(() => game),
  });
  loop.start();
  const save = () => useGameStore.getState().save();
  const autosave = setInterval(save, AUTOSAVE_MS);
  const onHide = () => {
    if (document.visibilityState === 'hidden') save();
  };
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', onHide);
  return () => {
    loop.stop();
    clearInterval(autosave);
    window.removeEventListener('beforeunload', save);
    document.removeEventListener('visibilitychange', onHide);
  };
}
