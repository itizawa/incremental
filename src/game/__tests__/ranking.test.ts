import { describe, expect, it } from 'vitest';
import { decodeResultCode, encodeResultCode } from '../../shared/resultCode';
import { addRecord, agiTimeMs, loadRecords, personalBest, resultCode } from '../ranking';
import type { AgiRecord } from '../types';

const record: AgiRecord = {
  realTimeMs: 3 * 86400 * 1000,
  activeTimeMs: 20 * 3600 * 1000,
  generation: 6,
  version: '1.0.0',
  achievedAt: 1_700_000_000_000,
};

class Mem {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
}

describe('結果コード', () => {
  it('エンコードしたものをデコードできる', () => {
    const code = resultCode(record, 'realTime');
    const p = decodeResultCode(code);
    expect(p).toEqual({
      v: '1.0.0',
      m: 'realTime',
      t: record.realTimeMs,
      g: 6,
      a: record.achievedAt,
    });
  });

  it('改ざんすると検証に失敗する', () => {
    const code = encodeResultCode({ v: '1.0.0', m: 'realTime', t: 1000, g: 1, a: 1 });
    const [body, sig] = code.split('.');
    const forged = encodeResultCode({ v: '1.0.0', m: 'realTime', t: 1, g: 1, a: 1 }).split('.')[0];
    expect(decodeResultCode(`${forged}.${sig}`)).toBeNull();
    expect(decodeResultCode(`${body}.00000000000000`)).toBeNull();
    expect(decodeResultCode('garbage')).toBeNull();
  });

  it('計測方法を切り替えられる', () => {
    expect(agiTimeMs(record, 'realTime')).toBe(record.realTimeMs);
    expect(agiTimeMs(record, 'activeTime')).toBe(record.activeTimeMs);
  });
});

describe('自己ベスト', () => {
  it('記録を保存し、同じ達成は重複させない', () => {
    const s = new Mem();
    addRecord(s, record);
    addRecord(s, record);
    addRecord(s, { ...record, achievedAt: 2, realTimeMs: 1000 });
    const list = loadRecords(s);
    expect(list).toHaveLength(2);
    expect(personalBest(list, '1.0.0')?.t).toBe(1000);
    expect(personalBest(list, '9.9.9')).toBeNull();
  });
});
