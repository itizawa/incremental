import { describe, expect, it } from 'vitest';
import { encodeResultCode } from '../../src/shared/resultCode';
import { rules, validateNickname, validateSubmission } from './validate';

const now = Date.UTC(2026, 9, 4);
const code = (t: number, a = now - 1000) =>
  encodeResultCode({ v: '1.0.0', m: 'realTime', t, g: 5, a });

describe('ランキング API の検証', () => {
  it('正しい送信を受け付ける', () => {
    const v = validateSubmission(
      { nickname: ' テスト太郎 ', code: code(rules.minTimeMs + 1) },
      now,
    );
    expect(v.ok).toBe(true);
    if (v.ok) expect(v.nickname).toBe('テスト太郎');
  });

  it('下限より速いタイムは拒否', () => {
    expect(validateSubmission({ nickname: 'a', code: code(1000) }, now)).toEqual({
      ok: false,
      error: 'time too short',
    });
  });

  it('改ざんされたコードは拒否', () => {
    const c = code(rules.minTimeMs + 1);
    expect(validateSubmission({ nickname: 'a', code: c.slice(0, -1) + '0' }, now).ok).toBe(false);
  });

  it('未来の日時は拒否', () => {
    expect(
      validateSubmission({ nickname: 'a', code: code(rules.minTimeMs + 1, now + 86400000) }, now)
        .ok,
    ).toBe(false);
  });

  it('ニックネームの長さと禁止語', () => {
    expect(validateNickname('')).not.toBeNull();
    expect(validateNickname('あ'.repeat(17))).not.toBeNull();
    expect(validateNickname('Admin様')).not.toBeNull();
    expect(validateNickname('a​b')).not.toBeNull();
    expect(validateNickname('GPU職人')).toBeNull();
  });
});
