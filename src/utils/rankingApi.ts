import type { RankingMetric } from '../shared/resultCode';

export interface RankingEntry {
  nickname: string;
  timeMs: number;
  generation: number;
  createdAt: string;
}

/**
 * API の URL。本番ビルドはゲームと同じ Worker の /api を使う。
 * 別の場所の API を使うときは VITE_RANKING_API_URL で上書きし、空文字なら無効にする。
 * 開発サーバー(npm run dev)では API が無いので無効(wrangler dev なら有効)
 */
export const RANKING_API_URL: string | undefined =
  import.meta.env.VITE_RANKING_API_URL ?? (import.meta.env.PROD ? '/api' : undefined);

export function isOnlineRankingEnabled(): boolean {
  return !!RANKING_API_URL;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!RANKING_API_URL) throw new Error('ranking api disabled');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${RANKING_API_URL.replace(/\/$/, '')}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'content-type': 'application/json', ...init?.headers },
    });
    const body = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
    return body;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchTopScores(version: string, metric: RankingMetric) {
  const q = new URLSearchParams({ version, metric });
  return request<{ scores: RankingEntry[] }>(`/scores?${q.toString()}`).then((r) => r.scores);
}

export function submitScore(nickname: string, code: string) {
  return request<{ ok: true; rank: number }>('/scores', {
    method: 'POST',
    body: JSON.stringify({ nickname, code }),
  });
}
