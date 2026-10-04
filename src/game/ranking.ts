import { balance } from '../data/balance';
import { encodeResultCode, type RankingMetric, type ResultPayload } from '../shared/resultCode';
import type { AgiRecord } from './types';

/**
 * ランキングの計測方法。未確定のため差し替えやすいよう1箇所で決める。
 * - realTime: 初回起動からの実時間(オフライン進行の上限は全員共通)
 * - activeTime: ゲームを開いていた時間のみ
 */
export function rankingMetric(): RankingMetric {
  return balance.ranking.metric;
}

export function agiTimeMs(record: AgiRecord, metric: RankingMetric = rankingMetric()): number {
  return metric === 'realTime' ? record.realTimeMs : record.activeTimeMs;
}

export function resultPayload(
  record: AgiRecord,
  metric: RankingMetric = rankingMetric(),
): ResultPayload {
  return {
    v: record.version,
    m: metric,
    t: Math.round(agiTimeMs(record, metric)),
    g: record.generation,
    a: record.achievedAt,
  };
}

export function resultCode(record: AgiRecord, metric: RankingMetric = rankingMetric()): string {
  return encodeResultCode(resultPayload(record, metric));
}

// --- 自己ベスト(セーブとは別に保存し、全データ削除でも残す) ---

export const RECORDS_KEY = 'gpu-ga-tarinai/agi-records';

export interface LocalRecord extends ResultPayload {
  code: string;
}

export function loadRecords(storage: Pick<Storage, 'getItem'> | undefined): LocalRecord[] {
  try {
    const raw = storage?.getItem(RECORDS_KEY);
    const list = raw ? (JSON.parse(raw) as LocalRecord[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** 同じ達成(achievedAt)が無ければ追加して返す */
export function addRecord(
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined,
  record: AgiRecord,
): LocalRecord[] {
  const list = loadRecords(storage);
  if (list.some((r) => r.a === record.achievedAt)) return list;
  const payload = resultPayload(record);
  const next = [...list, { ...payload, code: encodeResultCode(payload) }];
  try {
    storage?.setItem(RECORDS_KEY, JSON.stringify(next));
  } catch {
    // 保存できなくてもゲームは続行
  }
  return next;
}

export function personalBest(records: LocalRecord[], version?: string): LocalRecord | null {
  const filtered = records.filter((r) => !version || r.v === version);
  if (filtered.length === 0) return null;
  return filtered.reduce((best, r) => (r.t < best.t ? r : best));
}
