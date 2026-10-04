import { decodeResultCode, type ResultPayload } from '../../src/shared/resultCode';

/** サーバー側の妥当性チェック設定 */
export const rules = {
  /** これより速い AGI 到達は不正とみなす(ms) */
  minTimeMs: 6 * 3600 * 1000,
  nicknameMin: 1,
  nicknameMax: 16,
  /** 同一 IP からの送信間隔の下限(秒) */
  rateLimitSeconds: 60,
  /** 1回に返す件数 */
  topN: 50,
};

/** 禁止語(小文字で比較)。運用しながら追加する */
const BANNED = ['admin', '運営', 'fuck', 'shit', 'ちんこ', 'まんこ', '死ね', 'しね'];

export type Validation =
  | { ok: true; nickname: string; payload: ResultPayload; code: string }
  | { ok: false; error: string };

export function normalizeNickname(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFKC').replace(/\s+/g, ' ').trim() : '';
}

export function validateNickname(name: string): string | null {
  const len = [...name].length;
  if (len < rules.nicknameMin || len > rules.nicknameMax) return 'nickname length';
  // 制御文字・ゼロ幅文字を拒否
  if (/[\p{Cc}\p{Cf}]/u.test(name)) return 'nickname characters';
  const lower = name.toLowerCase();
  if (BANNED.some((w) => lower.includes(w))) return 'nickname not allowed';
  return null;
}

export function validateSubmission(body: unknown, now: number = Date.now()): Validation {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'invalid body' };
  const { nickname: rawName, code } = body as Record<string, unknown>;
  const nickname = normalizeNickname(rawName);
  const nameError = validateNickname(nickname);
  if (nameError) return { ok: false, error: nameError };
  if (typeof code !== 'string' || code.length > 1000) return { ok: false, error: 'invalid code' };
  const payload = decodeResultCode(code);
  if (!payload) return { ok: false, error: 'invalid code' };
  if (payload.t < rules.minTimeMs) return { ok: false, error: 'time too short' };
  if (payload.g < 1 || payload.g > 10000) return { ok: false, error: 'invalid generation' };
  // 未来の達成日時や、達成タイムより前に始めたことになる記録は弾く
  if (payload.a > now + 5 * 60 * 1000) return { ok: false, error: 'invalid date' };
  if (payload.m === 'realTime' && payload.a - payload.t < Date.UTC(2024, 0, 1)) {
    return { ok: false, error: 'invalid date' };
  }
  if (!/^\d+\.\d+\.\d+$/.test(payload.v)) return { ok: false, error: 'invalid version' };
  return { ok: true, nickname, payload, code: code.trim() };
}
