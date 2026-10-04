import { achievements } from '../data/achievements';
import { unlocks } from '../data/unlocks';
import { evaluate, type EvalContext } from './conditions';
import { addLog } from './log';
import { isAgi } from './scores';
import type { GameState } from './types';
import { GAME_VERSION } from './version';
import { ja } from '../i18n/ja';

/** ベンチマーク閾値などによる解放 */
export function checkUnlocks(state: GameState, ctx: EvalContext): GameState {
  let next = state;
  for (const u of unlocks) {
    if (next.unlocks.includes(u.id)) continue;
    if (!evaluate(u.condition, { ...ctx, state: next })) continue;
    next = { ...next, unlocks: [...next.unlocks, u.id] };
    next = addLog(next, 'unlock', `${ja.log.unlocked(u.name)} ${u.news}`, true);
    next = { ...next, news: { text: u.news, time: next.lastUpdate } };
  }
  return next;
}

export function checkAchievements(state: GameState, ctx: EvalContext): GameState {
  let next = state;
  for (const a of achievements) {
    if (next.persistent.achievements.includes(a.id)) continue;
    if (!evaluate(a.condition, { ...ctx, state: next })) continue;
    next = {
      ...next,
      persistent: { ...next.persistent, achievements: [...next.persistent.achievements, a.id] },
    };
    next = addLog(next, 'achievement', ja.log.achievement(a.icon, a.name), true);
  }
  return next;
}

export function updateBestScores(state: GameState, ctx: EvalContext): GameState {
  const best = state.persistent.lifetime.bestScores;
  let changed = false;
  const nextBest = { ...best };
  for (const [id, s] of Object.entries(ctx.scores)) {
    if (s > (best[id] ?? 0) + 0.01) {
      nextBest[id] = s;
      changed = true;
    }
  }
  if (!changed) return state;
  return {
    ...state,
    persistent: {
      ...state.persistent,
      lifetime: { ...state.persistent.lifetime, bestScores: nextBest },
    },
  };
}

/** 最初の AGI 到達を記録する(世代交代しても消えない) */
export function checkAgi(state: GameState, ctx: EvalContext): GameState {
  if (!isAgi(ctx.scores)) return state;
  const p = state.persistent;
  const alreadyThisGen = p.agiHistory.some((r) => r.generation === p.generation);
  if (alreadyThisGen) return state;
  const record = {
    realTimeMs: state.lastUpdate - p.firstLaunchAt,
    activeTimeMs: p.activeTimeMs,
    generation: p.generation,
    version: GAME_VERSION,
    achievedAt: state.lastUpdate,
  };
  const first = p.firstAgi === null;
  const next: GameState = {
    ...state,
    persistent: {
      ...p,
      firstAgi: p.firstAgi ?? record,
      agiHistory: [...p.agiHistory, record],
    },
  };
  return addLog(next, 'agi', first ? ja.log.agiFirst : ja.log.agiAgain(p.generation), true);
}
