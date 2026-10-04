import { tutorialSteps } from '../data/tutorial';
import { D, Decimal } from './decimal';
import { createInitialState } from './state';
import type { GameState } from './types';
import { SAVE_VERSION } from './version';

export const SAVE_KEY = 'gpu-ga-tarinai/save';
export const BACKUP_KEY = 'gpu-ga-tarinai/save-backup';
const EXPORT_PREFIX = 'GPUGT:';

type Raw = Record<string, unknown>;
export type Migration = (raw: Raw) => Raw;

const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);

/** version N のデータを N+1 に変換する関数 */
export const migrations: Record<number, Migration> = {
  // v2: チュートリアル追加。すでに学習ランを行ったセーブは完了扱いにする
  1: (raw) => {
    const p = isObj(raw.persistent) ? raw.persistent : null;
    const lifetime = p && isObj(p.lifetime) ? p.lifetime : null;
    const played =
      (typeof p?.generation === 'number' && p.generation > 1) ||
      (typeof lifetime?.runs === 'number' && lifetime.runs > 0);
    if (!p || !played) return raw;
    return { ...raw, persistent: { ...p, tutorial: tutorialSteps.map((s) => s.id) } };
  },
};

export function migrate(raw: Raw, table: Record<number, Migration> = migrations): Raw {
  let data = raw;
  let version = typeof data.version === 'number' ? data.version : 0;
  if (version > SAVE_VERSION) throw new Error(`unsupported save version ${version}`);
  while (version < SAVE_VERSION) {
    const fn = table[version];
    if (!fn) throw new Error(`no migration from version ${version}`);
    data = { ...fn(data), version: version + 1 };
    version++;
  }
  return data;
}

export function serialize(state: GameState): string {
  // Decimal は toJSON で文字列になる。通知は保存しない
  return JSON.stringify({ ...state, notifications: [] });
}

/** 既定値に保存データを重ねる(欠けたフィールドは既定値で補う) */
function mergeDefaults<T>(defaults: T, raw: unknown): T {
  if (defaults instanceof Decimal) {
    try {
      const d = D(raw as string);
      return (Number.isNaN(d.mantissa) ? defaults : d) as T;
    } catch {
      return defaults;
    }
  }
  if (Array.isArray(defaults)) return (Array.isArray(raw) ? raw : defaults) as T;
  if (isObj(defaults)) {
    if (!isObj(raw)) return defaults;
    const out: Raw = { ...raw };
    for (const [k, v] of Object.entries(defaults)) out[k] = mergeDefaults(v, raw[k]);
    return out as T;
  }
  if (defaults === null) return (raw === undefined ? null : raw) as T;
  return (typeof raw === typeof defaults ? raw : defaults) as T;
}

export function deserialize(json: string): GameState {
  const parsed: unknown = JSON.parse(json);
  if (!isObj(parsed)) throw new Error('invalid save');
  const raw = migrate(parsed);
  if (!isObj(raw.resources) || !isObj(raw.persistent) || typeof raw.lastUpdate !== 'number') {
    throw new Error('invalid save: missing fields');
  }
  const defaults = createInitialState(0, 0);
  const state = mergeDefaults(defaults, raw);
  if (!Number.isFinite(state.lastUpdate)) throw new Error('invalid save: lastUpdate');
  return { ...state, version: SAVE_VERSION, notifications: [] };
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function exportSave(state: GameState): string {
  return EXPORT_PREFIX + toBase64(serialize(state));
}

export function importSave(text: string): GameState {
  const trimmed = text.trim();
  const body = trimmed.startsWith(EXPORT_PREFIX) ? trimmed.slice(EXPORT_PREFIX.length) : trimmed;
  return deserialize(fromBase64(body));
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function saveToStorage(storage: StorageLike, state: GameState): void {
  const prev = storage.getItem(SAVE_KEY);
  if (prev) storage.setItem(BACKUP_KEY, prev);
  storage.setItem(SAVE_KEY, serialize(state));
}

/** 破損時はバックアップ、それも駄目なら null(新規ゲーム) */
export function loadFromStorage(storage: StorageLike): {
  state: GameState | null;
  recovered: boolean;
} {
  for (const [key, recovered] of [
    [SAVE_KEY, false],
    [BACKUP_KEY, true],
  ] as const) {
    const json = storage.getItem(key);
    if (!json) continue;
    try {
      return { state: deserialize(json), recovered };
    } catch {
      // 次の候補へ
    }
  }
  return { state: null, recovered: false };
}

export function clearStorage(storage: StorageLike): void {
  storage.removeItem(SAVE_KEY);
  storage.removeItem(BACKUP_KEY);
}
