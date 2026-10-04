import { describe, expect, it } from 'vitest';
import { balance } from '../../data/balance';
import { generatorById } from '../../data/generators';
import { buyUpgrade, collectData } from '../actions';
import { evaluate } from '../conditions';
import { D } from '../decimal';
import { buyGenerator, generatorCost, generatorCostBulk, maxAffordable } from '../economy';
import { computeModifiers } from '../modifiers';
import { allScores, progressForScore, scoreFromProgress } from '../scores';
import { tick } from '../tick';
import { canAffordRun, runCost, startRun } from '../training';
import { newGame, rich } from './helpers';

describe('tick', () => {
  it('同じ入力からは同じ結果になる(決定性)', () => {
    let a = rich(newGame(), 1e6);
    a = buyGenerator(a, 'crawler', computeModifiers(a), 10);
    a = startRun(a, computeModifiers(a));
    let b = a;
    for (let i = 0; i < 500; i++) {
      a = tick(a, 0.1);
      b = tick(b, 0.1);
    }
    expect(JSON.stringify(a)).toEqual(JSON.stringify(b));
  });

  it('設備の生産量ぶんリソースが増える', () => {
    let s = rich(newGame(), 1000);
    s = buyGenerator(s, 'crawler', computeModifiers(s), 2);
    const before = s.resources.data.toNumber();
    s = tick(s, 10);
    const expected = generatorById.crawler.baseProduction * 2 * 10;
    expect(s.resources.data.toNumber() - before).toBeCloseTo(expected, 5);
  });

  it('経過時間を記録する', () => {
    const s = tick(newGame(), 2);
    expect(s.lastUpdate).toBe(newGame().lastUpdate + 2000);
    expect(s.stats.genTime).toBe(2);
  });
});

describe('設備コスト', () => {
  it('所持数に応じて指数的に増える', () => {
    const mods = computeModifiers(newGame());
    const def = generatorById.crawler;
    expect(generatorCost(def, 0, mods).toNumber()).toBeCloseTo(def.baseCost);
    expect(generatorCost(def, 3, mods).toNumber()).toBeCloseTo(def.baseCost * def.costGrowth ** 3);
  });

  it('まとめ買いの総額は1台ずつの合計と一致する', () => {
    const mods = computeModifiers(newGame());
    const def = generatorById.gpu_rack;
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += generatorCost(def, 5 + i, mods).toNumber();
    expect(generatorCostBulk(def, 5, 10, mods).toNumber()).toBeCloseTo(sum, 3);
  });

  it('最大購入数は払える範囲に収まる', () => {
    const mods = computeModifiers(newGame());
    const def = generatorById.crawler;
    const n = maxAffordable(def, 0, D(1000), mods);
    expect(generatorCostBulk(def, 0, n, mods).lte(1000)).toBe(true);
    expect(generatorCostBulk(def, 0, n + 1, mods).gt(1000)).toBe(true);
  });

  it('資金不足では買えない', () => {
    const s = newGame();
    const after = buyGenerator(s, 'datacenter', computeModifiers(s));
    expect(after).toBe(s);
  });
});

describe('学習ラン', () => {
  it('開始時にデータと計算力を消費する', () => {
    const s = rich(newGame(), 100);
    const mods = computeModifiers(s);
    const cost = runCost(s, 'small', mods);
    const after = startRun(s, mods);
    expect(after.run).not.toBeNull();
    expect(after.resources.data.toNumber()).toBeCloseTo(100 - cost.data.toNumber());
    expect(after.resources.compute.toNumber()).toBeCloseTo(100 - cost.compute.toNumber());
  });

  it('資源不足では開始できない', () => {
    const s = newGame();
    expect(canAffordRun(s, 'small', computeModifiers(s))).toBe(false);
    expect(startRun(s, computeModifiers(s)).run).toBeNull();
  });

  it('完了するとベンチマークの進捗が増える', () => {
    let s = rich(newGame(), 100);
    s = startRun(s, computeModifiers(s));
    s = tick(s, 20);
    expect(s.run).toBeNull();
    expect(s.stats.runs).toBe(1);
    const scores = allScores(s);
    if (s.lastRun?.success) expect(scores.math).toBeGreaterThan(0);
  });

  it('自動連続実行がないと次のランは始まらない', () => {
    let s = rich(newGame(), 1000);
    s = startRun(s, computeModifiers(s));
    s = tick(s, 9);
    expect(s.run).toBeNull();
    s = tick(s, 9);
    expect(s.stats.runs).toBe(1);
  });

  it('自動連続実行があると資源がある限り続けて実行する', () => {
    let s = rich(newGame(), 1e6);
    s = { ...s, persistent: { ...s.persistent, lifetime: { ...s.persistent.lifetime, runs: 5 } } };
    s = buyUpgrade(s, 'auto_retrain');
    expect(s.upgrades).toContain('auto_retrain');
    s = tick(s, 80);
    expect(s.stats.runs).toBeGreaterThanOrEqual(9);
  });

  it('大きな dt でも複数回完了できる', () => {
    let s = rich(newGame(), 1e6);
    s = { ...s, upgrades: ['auto_retrain'] };
    s = tick(s, 800);
    expect(s.stats.runs).toBe(100);
  });
});

describe('スコアカーブ', () => {
  it('0〜100 に収まり単調増加する', () => {
    let prev = -1;
    for (const p of [0, 1, 10, 1e3, 1e6, 1e9, 1e15]) {
      const s = scoreFromProgress(p, 1e6);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThan(100);
      expect(s).toBeGreaterThan(prev);
      prev = s;
    }
  });

  it('難易度と同じ進捗で50%', () => {
    expect(scoreFromProgress(1e6, 1e6)).toBeCloseTo(50);
  });

  it('progressForScore は逆関数', () => {
    const p = progressForScore(80, 1e6);
    expect(scoreFromProgress(p, 1e6)).toBeCloseTo(80);
  });
});

describe('条件式', () => {
  it('all / any / not を評価できる', () => {
    const s = rich(newGame(), 500);
    const ctx = { state: s, scores: allScores(s) };
    expect(evaluate({ type: 'resource', resource: 'funds', gte: 500 }, ctx)).toBe(true);
    expect(
      evaluate(
        {
          type: 'all',
          of: [
            { type: 'resource', resource: 'funds', gte: 1 },
            { type: 'not', of: { type: 'runs', gte: 1 } },
          ],
        },
        ctx,
      ),
    ).toBe(true);
    expect(
      evaluate(
        {
          type: 'any',
          of: [
            { type: 'runs', gte: 1 },
            { type: 'generation', gte: 2 },
          ],
        },
        ctx,
      ),
    ).toBe(false);
  });
});

describe('手動収集', () => {
  it('クリックでデータが増え、統計に記録される', () => {
    const s = collectData(newGame());
    expect(s.resources.data.toNumber()).toBeCloseTo(balance.click.baseData);
    expect(s.persistent.lifetime.clicks).toBe(1);
  });
});

describe('ログ', () => {
  it('自動連続実行中の失敗はログに残さない', () => {
    let s = rich(newGame(), 1e9);
    s = { ...s, upgrades: ['auto_retrain'] };
    s = tick(s, 8000);
    expect(s.stats.failedRuns).toBeGreaterThan(0);
    expect(s.log.some((e) => e.text.includes('発散'))).toBe(false);
  });
});
