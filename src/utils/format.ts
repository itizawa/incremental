import { Decimal } from '../game/decimal';

export type NumberFormat = 'short' | 'scientific';

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

function trim(n: number, digits: number): string {
  return n.toFixed(digits).replace(/\.?0+$/, '');
}

/** 1.23M / 1.23e12 形式の数値表示 */
export function formatNumber(value: Decimal | number, mode: NumberFormat = 'short'): string {
  const d = value instanceof Decimal ? value : new Decimal(value);
  if (d.lt(0)) return '-' + formatNumber(d.neg(), mode);
  const n = d.toNumber();
  if (d.lt(1000)) {
    if (n === 0) return '0';
    if (n < 10) return trim(n, 2);
    if (n < 100) return trim(n, 1);
    return Math.floor(n).toString();
  }
  const exp = d.exponent;
  if (mode === 'scientific') return `${d.mantissa.toFixed(2)}e${exp}`;
  const tier = Math.floor(exp / 3);
  if (tier >= SUFFIXES.length) return `${d.mantissa.toFixed(2)}e${exp}`;
  const scaled = d.mantissa * 10 ** (exp - tier * 3);
  return `${scaled.toFixed(scaled < 10 ? 2 : scaled < 100 ? 1 : 0)}${SUFFIXES[tier]}`;
}

export function formatPercent(v: number, digits = 1): string {
  return `${v.toFixed(digits)}%`;
}

/** 秒数を「1時間2分」のように */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}日${h}時間${m}分`;
  if (h > 0) return `${h}時間${m}分`;
  if (m > 0) return `${m}分${sec}秒`;
  return `${sec}秒`;
}
