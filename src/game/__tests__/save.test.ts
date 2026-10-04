import { describe, expect, it } from 'vitest';
import { computeModifiers } from '../modifiers';
import { buyGenerator } from '../economy';
import { advance, offlineCapSeconds, simulateOffline } from '../offline';
import {
  deserialize,
  exportSave,
  importSave,
  loadFromStorage,
  migrate,
  saveToStorage,
  serialize,
  SAVE_KEY,
  type StorageLike,
} from '../save';
import { tick } from '../tick';
import { SAVE_VERSION } from '../version';
import { newGame, rich } from './helpers';

class MemoryStorage implements StorageLike {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

function sample() {
  let s = rich(newGame(), 5000);
  s = buyGenerator(s, 'crawler', computeModifiers(s), 5);
  s = { ...s, upgrades: ['auto_retrain'] };
  return tick(s, 30);
}

describe('セーブ', () => {
  it('シリアライズして戻すと同じ状態になる', () => {
    const s = sample();
    const restored = deserialize(serialize(s));
    expect(restored.resources.data.eq(s.resources.data)).toBe(true);
    expect(restored.persistent.lifetime.dataEarned.eq(s.persistent.lifetime.dataEarned)).toBe(true);
    expect(serialize(restored)).toEqual(serialize(s));
  });

  it('エクスポート文字列からインポートできる', () => {
    const s = sample();
    const code = exportSave(s);
    expect(code.startsWith('GPUGT:')).toBe(true);
    expect(serialize(importSave(code))).toEqual(serialize(s));
  });

  it('壊れた文字列はエラーになる', () => {
    expect(() => importSave('GPUGT:!!!')).toThrow();
    expect(() => deserialize('{"version":1}')).toThrow();
  });

  it('欠けたフィールドは既定値で補う', () => {
    const raw = JSON.parse(serialize(sample()));
    delete raw.buffs;
    delete raw.persistent.agiHistory;
    const s = deserialize(JSON.stringify(raw));
    expect(s.buffs).toEqual([]);
    expect(s.persistent.agiHistory).toEqual([]);
  });

  it('マイグレーション関数を順に適用する', () => {
    const table = {
      [SAVE_VERSION - 1]: (raw: Record<string, unknown>) => ({ ...raw, migrated: true }),
    };
    const out = migrate({ version: SAVE_VERSION - 1 }, table);
    expect(out).toEqual({ version: SAVE_VERSION, migrated: true });
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
  });

  it('破損時はバックアップから復旧する', () => {
    const storage = new MemoryStorage();
    const s = sample();
    saveToStorage(storage, s);
    saveToStorage(storage, s);
    storage.setItem(SAVE_KEY, '{broken');
    const loaded = loadFromStorage(storage);
    expect(loaded.recovered).toBe(true);
    expect(loaded.state).not.toBeNull();
  });

  it('何もなければ null', () => {
    expect(loadFromStorage(new MemoryStorage()).state).toBeNull();
  });
});

describe('オフライン進行', () => {
  it('粗いステップでもオンライン連続進行との誤差が小さい', () => {
    let s = rich(newGame(), 1e4);
    const mods = computeModifiers(s);
    s = buyGenerator(s, 'crawler', mods, 10);
    s = buyGenerator(s, 'gaming_pc', computeModifiers(s), 10);
    s = { ...s, upgrades: ['auto_retrain'] };
    const online = advance(s, 3600, { offline: true }, 36000);
    const coarse = advance(s, 3600, { offline: true }, 100);
    const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(1, Math.abs(a));
    expect(
      rel(online.stats.dataEarned.toNumber(), coarse.stats.dataEarned.toNumber()),
    ).toBeLessThan(0.05);
    expect(Math.abs(online.stats.runs - coarse.stats.runs)).toBeLessThanOrEqual(
      Math.max(2, online.stats.runs * 0.05),
    );
  });

  it('上限時間で切り詰め、サマリーを返す', () => {
    let s = rich(newGame(), 1e4);
    s = buyGenerator(s, 'crawler', computeModifiers(s), 3);
    const cap = offlineCapSeconds(s);
    const now = s.lastUpdate + (cap + 3600) * 1000;
    const { state, summary } = simulateOffline(s, now);
    expect(summary.capped).toBe(true);
    expect(summary.simulatedSeconds).toBe(cap);
    expect(summary.gained.data.gt(0)).toBe(true);
    expect(state.lastUpdate).toBe(now);
  });

  it('オフライン中はイベントが発生しない', () => {
    const s = rich(newGame(), 1e6);
    const { state } = simulateOffline(s, s.lastUpdate + 3600 * 1000);
    expect(state.pendingEvent).toBeNull();
    expect(state.persistent.activeTimeMs).toBe(0);
  });
});
