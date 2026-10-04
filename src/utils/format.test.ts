import { describe, expect, it } from 'vitest';
import { D } from '../game/decimal';
import { formatDuration, formatNumber } from './format';

describe('formatNumber', () => {
  it('小さい数はそのまま', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(1.5)).toBe('1.5');
    expect(formatNumber(999)).toBe('999');
  });
  it('大きい数は接尾辞', () => {
    expect(formatNumber(1234)).toBe('1.23K');
    expect(formatNumber(1.23e6)).toBe('1.23M');
    expect(formatNumber(45.6e9)).toBe('45.6B');
  });
  it('科学表記モード', () => {
    expect(formatNumber(1.23e12, 'scientific')).toBe('1.23e12');
  });
  it('接尾辞の範囲を超えたら科学表記', () => {
    expect(formatNumber(D('1e100'))).toBe('1.00e100');
  });
});

describe('formatDuration', () => {
  it('単位を切り替える', () => {
    expect(formatDuration(5)).toBe('5秒');
    expect(formatDuration(65)).toBe('1分5秒');
    expect(formatDuration(3700)).toBe('1時間1分');
    expect(formatDuration(90000)).toBe('1日1時間0分');
  });
});
