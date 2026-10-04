import type { NumberFormat } from '../utils/format';

export type Theme = 'system' | 'light' | 'dark';
export type BuyAmount = 1 | 10 | 'max';

export interface Settings {
  numberFormat: NumberFormat;
  theme: Theme;
  offlineNotify: boolean;
  buyAmount: BuyAmount;
  audio: {
    muted: boolean;
    bgmVolume: number;
    seVolume: number;
  };
  ranking: {
    nickname: string;
    optIn: boolean;
  };
}

export const SETTINGS_KEY = 'gpu-ga-tarinai/settings';

export const defaultSettings: Settings = {
  numberFormat: 'short',
  theme: 'system',
  offlineNotify: true,
  buyAmount: 1,
  // ブラウザの自動再生制限に合わせて初期状態はミュート
  audio: { muted: true, bgmVolume: 0.4, seVolume: 0.6 },
  ranking: { nickname: '', optIn: false },
};

export function loadSettings(storage: Pick<Storage, 'getItem'> | undefined): Settings {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      ...defaultSettings,
      ...parsed,
      audio: { ...defaultSettings.audio, ...parsed.audio },
      ranking: { ...defaultSettings.ranking, ...parsed.ranking },
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(storage: Pick<Storage, 'setItem'> | undefined, s: Settings) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // 保存できない環境(プライベートモードなど)は無視
  }
}
