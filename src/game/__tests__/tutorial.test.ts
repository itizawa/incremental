import { describe, expect, it } from 'vitest';
import { tutorialSteps } from '../../data/tutorial';
import { collectData } from '../actions';
import { D } from '../decimal';
import { buyGenerator } from '../economy';
import { computeModifiers } from '../modifiers';
import { prestige } from '../prestige';
import { deserialize, serialize } from '../save';
import { progressForScore, benchDifficulty } from '../scores';
import { tick } from '../tick';
import { currentTutorialStep, isFeatureVisible, isTutorialDone, skipTutorial } from '../tutorial';
import type { GameState } from '../types';
import { newGame } from './helpers';

function clicks(state: GameState, n: number): GameState {
  let s = state;
  for (let i = 0; i < n; i++) s = collectData(s);
  return s;
}

function withRuns(state: GameState, runs: number): GameState {
  const p = state.persistent;
  return { ...state, persistent: { ...p, lifetime: { ...p.lifetime, runs } } };
}

describe('チュートリアル', () => {
  it('最初はデータ収集だけで、他の機能は隠れている', () => {
    const s = newGame();
    expect(currentTutorialStep(s)?.id).toBe('collect');
    for (const f of ['funds', 'generators', 'compute', 'training', 'benchmarks'] as const) {
      expect(isFeatureVisible(s, f)).toBe(false);
    }
  });

  it('条件を満たすと1ステップずつ進み、機能が段階的に表示される', () => {
    let s = tick(clicks(newGame(), 5), 0.1);
    expect(currentTutorialStep(s)?.id).toBe('buy_pc');
    expect(isFeatureVisible(s, 'generators')).toBe(true);
    expect(isFeatureVisible(s, 'training')).toBe(false);
    expect(s.notifications.some((n) => n.text === tutorialSteps[0].doneText)).toBe(true);

    s = tick(buyGenerator(s, 'gaming_pc', computeModifiers(s), 1), 0.1);
    expect(currentTutorialStep(s)?.id).toBe('first_run');
    expect(isFeatureVisible(s, 'training')).toBe(true);
    expect(isFeatureVisible(s, 'benchmarks')).toBe(false);

    s = tick(withRuns(s, 1), 0.1);
    expect(isFeatureVisible(s, 'benchmarks')).toBe(true);
    expect(isFeatureVisible(s, 'events')).toBe(false);

    s = tick(withRuns(s, 3), 0.1);
    expect(isTutorialDone(s)).toBe(true);
    expect(isFeatureVisible(s, 'events')).toBe(true);
  });

  it('ステップは順番にしか進まない', () => {
    const s = tick(withRuns(newGame(), 5), 0.1);
    // 手動収集をしていないので最初のステップで止まる
    expect(currentTutorialStep(s)?.id).toBe('collect');
  });

  it('チュートリアル中はランダムイベントが発生しない', () => {
    const s = tick({ ...newGame(), eventTimer: 0.05 }, 0.1);
    expect(s.pendingEvent).toBeNull();
    const done = tick({ ...skipTutorial(newGame()), eventTimer: 0.05 }, 0.1);
    expect(done.pendingEvent).not.toBeNull();
  });

  it('スキップするとすべて完了する', () => {
    const s = skipTutorial(newGame());
    expect(isTutorialDone(s)).toBe(true);
    expect(isFeatureVisible(s, 'menus')).toBe(true);
  });

  it('世代交代しても進行は引き継がれる', () => {
    let s = skipTutorial(newGame());
    const reason = progressForScore(50, benchDifficulty(s, 'reason'));
    s = { ...s, progress: { reason }, resources: { ...s.resources, funds: D(1) } };
    const next = prestige(s);
    expect(next.persistent.generation).toBe(2);
    expect(isTutorialDone(next)).toBe(true);
  });

  it('旧セーブは遊んだ形跡があればチュートリアル完了扱いになる', () => {
    const played = JSON.parse(serialize(withRuns(newGame(), 2)));
    delete played.persistent.tutorial;
    played.version = 1;
    expect(isTutorialDone(deserialize(JSON.stringify(played)))).toBe(true);

    const fresh = JSON.parse(serialize(newGame()));
    delete fresh.persistent.tutorial;
    fresh.version = 1;
    expect(currentTutorialStep(deserialize(JSON.stringify(fresh)))?.id).toBe('collect');
  });
});
