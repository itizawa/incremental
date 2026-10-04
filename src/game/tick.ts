import { generators } from '../data/generators';
import type { EvalContext } from './conditions';
import { addResources, generatorCost, isGeneratorUnlocked, productionRates } from './economy';
import { buyGenerator } from './economy';
import { updateContracts } from './contracts';
import { updateEvents, updateNews } from './events';
import { computeModifiers, isAutomationActive, type Modifiers } from './modifiers';
import { checkAchievements, checkAgi, checkUnlocks, updateBestScores } from './progression';
import { Rng } from './rng';
import { allScores } from './scores';
import { checkTutorial, isFeatureVisible } from './tutorial';
import { chooseAutoRun, completeRun, startRun } from './training';
import type { GameState } from './types';

export interface TickOptions {
  /** オフライン進行中(イベント・ニュースを止め、アクティブ時間に数えない) */
  offline?: boolean;
}

const MAX_RUNS_PER_TICK = 500;

function updateBuffs(state: GameState, dt: number): GameState {
  if (state.buffs.length === 0) return state;
  return {
    ...state,
    buffs: state.buffs
      .map((b) => ({ ...b, remaining: b.remaining - dt }))
      .filter((b) => b.remaining > 0),
  };
}

function tryAutoStart(state: GameState, mods: Modifiers): GameState {
  if (state.run || !isAutomationActive(state, mods, 'autoRun')) return state;
  const { model, recipe } = chooseAutoRun(
    state,
    mods,
    allScores(state),
    isAutomationActive(state, mods, 'autoModel'),
    isAutomationActive(state, mods, 'autoRecipe'),
  );
  return startRun(state, mods, model, recipe);
}

function updateTraining(
  state: GameState,
  dt: number,
  mods: Modifiers,
  computeRate: number,
  rng: Rng,
): GameState {
  let next = tryAutoStart(state, mods);
  let remaining = dt * mods.runSpeedMult;
  for (let i = 0; i < MAX_RUNS_PER_TICK && next.run && remaining > 0; i++) {
    const run = next.run;
    const need = run.duration - run.elapsed;
    if (remaining < need) {
      next = { ...next, run: { ...run, elapsed: run.elapsed + remaining } };
      break;
    }
    remaining -= need;
    next = completeRun(next, mods, computeRate, rng, allScores(next));
    next = tryAutoStart(next, mods);
  }
  return next;
}

/** 一番安い設備を自動購入(ひらめきツリーの「自動調達」) */
function updateAutoBuy(state: GameState, mods: Modifiers, maxPurchases: number): GameState {
  if (!isAutomationActive(state, mods, 'autoBuy')) return state;
  let next = state;
  for (let i = 0; i < maxPurchases; i++) {
    const candidates = generators
      .filter((g) => isGeneratorUnlocked(next, g))
      .map((g) => ({ g, cost: generatorCost(g, next.generators[g.id] ?? 0, mods) }))
      .sort((a, b) => a.cost.cmp(b.cost));
    const cheapest = candidates[0];
    if (!cheapest || next.resources.funds.lt(cheapest.cost)) break;
    next = buyGenerator(next, cheapest.g.id, mods, 1);
  }
  return next;
}

/** 純粋なゲーム更新。dt は秒 */
export function tick(state: GameState, dt: number, options: TickOptions = {}): GameState {
  if (dt <= 0) return state;
  const offline = options.offline ?? false;
  const rng = new Rng(state.rngSeed);
  const mods = computeModifiers(state);
  const scores = allScores(state);
  const rates = productionRates(state, mods, scores);
  const efficiency = offline ? mods.offlineEfficiency : 1;

  let next = addResources(state, {
    data: rates.data * dt * efficiency,
    compute: rates.compute * dt * efficiency,
    funds: rates.funds * dt * efficiency,
  });
  next = updateBuffs(next, dt);
  next = updateTraining(next, dt, mods, rates.compute, rng);
  next = updateContracts(next, dt, mods, scores, rates);
  next = updateAutoBuy(next, mods, offline ? 50 : 1);
  next = {
    ...next,
    lastUpdate: next.lastUpdate + dt * 1000,
    stats: { ...next.stats, genTime: next.stats.genTime + dt },
    persistent: offline
      ? next.persistent
      : { ...next.persistent, activeTimeMs: next.persistent.activeTimeMs + dt * 1000 },
  };

  const ctx: EvalContext = { state: next, scores: allScores(next) };
  next = checkTutorial(next, ctx);
  next = checkUnlocks(next, ctx);
  next = checkAchievements(next, ctx);
  next = updateBestScores(next, ctx);
  next = checkAgi(next, ctx);
  if (!offline) {
    // ランダムイベントはチュートリアルで基本操作を覚えてから
    if (isFeatureVisible(next, 'events')) {
      next = updateEvents(next, dt, { ...ctx, state: next }, mods, rng);
    }
    next = updateNews(next, dt, { ...ctx, state: next }, rng);
  }
  return { ...next, rngSeed: rng.seed, notifications: next.notifications.slice(-10) };
}
