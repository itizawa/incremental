/**
 * AGI 達成タイムの「結果コード」。ゲーム本体とランキング API で共有する。
 * ハッシュはクライアントに埋め込まれているため完全な改ざん防止にはならない(カジュアルなランキング用)。
 */

export type RankingMetric = 'realTime' | 'activeTime';

export interface ResultPayload {
  /** ゲームバージョン */
  v: string;
  /** 計測方法 */
  m: RankingMetric;
  /** 達成タイム(ms) */
  t: number;
  /** 到達世代 */
  g: number;
  /** 達成日時(epoch ms) */
  a: number;
}

const SALT = 'gpu-ga-tarinai:agi:v1';

/** cyrb53(53bit の非暗号学的ハッシュ)を16進文字列で返す */
export function hash53(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeResultCode(payload: ResultPayload): string {
  const body = toBase64Url(JSON.stringify(payload));
  return `AGI-${body}.${hash53(body + SALT)}`;
}

/** 検証に失敗したら null */
export function decodeResultCode(code: string): ResultPayload | null {
  const m = /^AGI-([A-Za-z0-9_-]+)\.([0-9a-f]{14})$/.exec(code.trim());
  if (!m) return null;
  const [, body, sig] = m;
  if (hash53(body + SALT) !== sig) return null;
  try {
    const p = JSON.parse(fromBase64Url(body)) as Partial<ResultPayload>;
    if (
      typeof p.v !== 'string' ||
      (p.m !== 'realTime' && p.m !== 'activeTime') ||
      typeof p.t !== 'number' ||
      !Number.isFinite(p.t) ||
      p.t < 0 ||
      typeof p.g !== 'number' ||
      typeof p.a !== 'number'
    ) {
      return null;
    }
    return { v: p.v, m: p.m, t: p.t, g: p.g, a: p.a };
  } catch {
    return null;
  }
}
