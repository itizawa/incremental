import { describe, expect, it } from 'vitest';
import { balance } from '../../data/balance';
import { eventById, events } from '../../data/events';
import {
  assignResearcher,
  buyUpgrade,
  hireResearcher,
  investAlignment,
  resolveEvent,
  visibleUpgrades,
} from '../actions';
import { evaluate } from '../conditions';
import { D } from '../decimal';
import { eligibleEvents, flameMultiplier, updateEvents } from '../events';
import { computeModifiers } from '../modifiers';
import { buyTreeNode, canPrestige, insightGain, prestige } from '../prestige';
import { Rng } from '../rng';
import { allScores, benchDifficulty, progressForScore } from '../scores';
import { tick } from '../tick';
import { researcherMult, runGains } from '../training';
import type { GameState } from '../types';
import { newGame, rich } from './helpers';

function withScores(state: GameState, score: number): GameState {
  const progress: GameState['progress'] = {};
  for (const id of ['math', 'code', 'common', 'lang', 'reason', 'safety'] as const) {
    progress[id] = progressForScore(score, benchDifficulty(state, id));
  }
  return { ...state, progress };
}

describe('研究者', () => {
  it('解放後に雇用・割り当てでき、割り当て先の伸びが上がる', () => {
    let s = rich(newGame(), 1e6);
    expect(hireResearcher(s)).toBe(s);
    s = { ...s, unlocks: ['researchers'] };
    s = hireResearcher(hireResearcher(s));
    expect(s.researchers.hired).toBe(2);
    s = assignResearcher(s, 'reason', 5);
    expect(s.researchers.assigned.reason).toBe(2);
    const mods = computeModifiers(s);
    expect(researcherMult(s, 'reason', mods)).toBeGreaterThan(1);
    const gains = runGains(s, mods, 'small', 'balanced', 0);
    expect(gains.reason!).toBeGreaterThan(gains.math!);
    s = assignResearcher(s, 'reason', -1);
    expect(s.researchers.assigned.reason).toBe(1);
  });

  it('上限を超えて雇えない', () => {
    let s = rich(newGame(), 1e30);
    s = { ...s, unlocks: ['researchers'] };
    for (let i = 0; i < 50; i++) s = hireResearcher(s);
    expect(s.researchers.hired).toBe(balance.researchers.baseCap);
  });
});

describe('アップグレード', () => {
  it('排他グループは片方しか買えない', () => {
    let s = rich(newGame(), 1e9);
    s = { ...s, unlocks: ['tier2'] };
    s = buyUpgrade(s, 'strategy_open');
    expect(s.upgrades).toContain('strategy_open');
    const after = buyUpgrade(s, 'strategy_closed');
    expect(after.upgrades).not.toContain('strategy_closed');
    expect(visibleUpgrades(s).some((u) => u.id === 'strategy_closed')).toBe(false);
  });

  it('条件を満たさないものは買えない', () => {
    const s = rich(newGame(), 1e9);
    expect(buyUpgrade(s, 'flash_attention').upgrades).not.toContain('flash_attention');
  });
});

describe('アライメント投資', () => {
  it('資金の一部を安全性に回す', () => {
    let s = rich(newGame(), 1000);
    s = { ...s, unlocks: ['alignment'] };
    s = investAlignment(s);
    expect(s.alignmentSpent.toNumber()).toBe(1000 * balance.alignment.investFraction);
  });
});

describe('イベント', () => {
  it('安全性が低いほど炎上倍率が高い', () => {
    const mods = computeModifiers(newGame());
    expect(flameMultiplier(0, mods)).toBeCloseTo(balance.flame.maxMult);
    expect(flameMultiplier(balance.flame.safeScore, mods)).toBe(1);
    expect(flameMultiplier(10, mods)).toBeGreaterThan(flameMultiplier(40, mods));
  });

  it('重み付き抽選は重みに比例する', () => {
    const rng = new Rng(1);
    const items = [
      { id: 'a', w: 1 },
      { id: 'b', w: 3 },
    ];
    let b = 0;
    for (let i = 0; i < 4000; i++) if (rng.pickWeighted(items, (x) => x.w)?.id === 'b') b++;
    expect(b / 4000).toBeGreaterThan(0.7);
    expect(b / 4000).toBeLessThan(0.8);
  });

  it('クールダウン中のイベントは抽選対象外', () => {
    const s = { ...rich(newGame(), 1e6), eventCooldowns: { cat_on_keyboard: 100 } };
    const ctx = { state: s, scores: allScores(s) };
    expect(eligibleEvents(ctx).some((e) => e.id === 'cat_on_keyboard')).toBe(false);
  });

  it('タイマーが切れるとイベントが発生し、選択で解決する', () => {
    let s = { ...rich(newGame(), 1e6), eventTimer: 0.05 };
    const mods = computeModifiers(s);
    s = updateEvents(s, 0.1, { state: s, scores: allScores(s) }, mods, new Rng(3));
    expect(s.pendingEvent).not.toBeNull();
    expect(s.eventCooldowns[s.pendingEvent!.id]).toBe(eventById[s.pendingEvent!.id].cooldown);
    s = resolveEvent(s, 0);
    expect(s.pendingEvent).toBeNull();
    expect(s.persistent.lifetime.events).toBe(1);
  });

  it('すべてのイベントのすべての選択肢を解決できる', () => {
    for (const e of events) {
      e.choices.forEach((_, i) => {
        let s: GameState = withScores(rich(newGame(), 1e6), 30);
        s = { ...s, pendingEvent: { id: e.id } };
        s = resolveEvent(s, i);
        expect(s.pendingEvent).toBeNull();
        expect(s.resources.funds.gte(0)).toBe(true);
      });
    }
  });
});

describe('世代交代', () => {
  it('条件を満たさないと実行できない', () => {
    const s = newGame();
    expect(prestige(s)).toBe(s);
  });

  it('リセット対象と引き継ぎ対象が分離されている', () => {
    let s = withScores(rich(newGame(), 1e9), 50);
    s = {
      ...s,
      generators: { crawler: 10 },
      upgrades: ['mouse_macro'],
      unlocks: ['researchers'],
      researchers: { hired: 2, assigned: { math: 2 } },
      persistent: { ...s.persistent, achievements: ['click_1'], tree: [] },
    };
    expect(canPrestige(allScores(s))).toBe(true);
    const gain = insightGain(s, allScores(s), computeModifiers(s));
    expect(gain).toBeGreaterThan(0);
    const next = prestige(s);
    expect(next.persistent.generation).toBe(2);
    expect(next.persistent.insight.toNumber()).toBe(gain);
    expect(next.persistent.achievements).toEqual(['click_1']);
    expect(next.generators).toEqual({});
    expect(next.upgrades).toEqual([]);
    expect(next.researchers.hired).toBe(0);
    expect(next.resources.funds.toNumber()).toBe(balance.start.funds);
    expect(allScores(next).math).toBe(0);
  });

  it('世代が進むとひらめき獲得は逓減する', () => {
    const s = withScores(newGame(), 50);
    const mods = computeModifiers(s);
    const g1 = insightGain(s, allScores(s), mods);
    const s5 = { ...s, persistent: { ...s.persistent, generation: 5 } };
    const g5 = insightGain(s5, allScores(s), mods);
    expect(g5).toBeLessThan(g1);
  });

  it('ひらめきツリーの効果が反映される', () => {
    let s = newGame();
    s = { ...s, persistent: { ...s.persistent, insight: D(10) } };
    const before = computeModifiers(s).resourceMult.data;
    s = buyTreeNode(s, 'legacy_crawlers');
    expect(s.persistent.tree).toContain('legacy_crawlers');
    expect(s.persistent.insight.toNumber()).toBe(9);
    expect(computeModifiers(s).resourceMult.data).toBeCloseTo(before * 2);
    // 前提が足りないノードは買えない
    expect(buyTreeNode(s, 'industrial_scale').persistent.tree).not.toContain('industrial_scale');
  });

  it('最初の AGI 到達時刻は世代交代しても残る', () => {
    let s = withScores(newGame(), 95);
    s = tick(s, 0.1);
    expect(s.persistent.firstAgi).not.toBeNull();
    const rec = s.persistent.firstAgi;
    s = prestige(s);
    expect(s.persistent.firstAgi).toEqual(rec);
    expect(evaluate({ type: 'agi' }, { state: s, scores: allScores(s) })).toBe(true);
  });
});
