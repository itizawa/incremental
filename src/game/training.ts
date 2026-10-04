import { balance } from '../data/balance';
import { benchmarkById, coreBenchmarks } from '../data/benchmarks';
import { generators } from '../data/generators';
import {
  modelSizeById,
  modelSizes,
  recipeById,
  recipes,
  type ModelSizeDef,
} from '../data/training';
import { D } from './decimal';
import { addLog } from './log';
import { isAutomationActive, type Modifiers } from './modifiers';
import { Rng } from './rng';
import { allScores, visibleBenchmarks, type Scores } from './scores';
import type { BenchmarkId, GameState } from './types';
import { ja } from '../i18n/ja';

export function runCostScale(generation: number): number {
  return balance.prestige.runCostGrowth ** (generation - 1);
}

export function isModelUnlocked(state: GameState, def: ModelSizeDef): boolean {
  return !def.unlock || state.unlocks.includes(def.unlock);
}

export function isRecipeAvailable(recipeId: string, mods: Modifiers): boolean {
  const r = recipeById[recipeId];
  return !!r && (!r.requiresFlag || mods.owned.has(r.requiresFlag));
}

export function runCost(state: GameState, modelId: string, mods: Modifiers) {
  const def = modelSizeById[modelId];
  const scale = runCostScale(state.persistent.generation) * mods.runCostMult;
  return { data: D(def.dataCost * scale), compute: D(def.computeCost * scale) };
}

export function canAffordRun(state: GameState, modelId: string, mods: Modifiers): boolean {
  const cost = runCost(state, modelId, mods);
  return state.resources.data.gte(cost.data) && state.resources.compute.gte(cost.compute);
}

export function startRun(
  state: GameState,
  mods: Modifiers,
  modelId = state.selectedModel,
  recipeId = state.selectedRecipe,
): GameState {
  if (state.run) return state;
  const def = modelSizeById[modelId];
  if (!def || !isModelUnlocked(state, def) || !isRecipeAvailable(recipeId, mods)) return state;
  const cost = runCost(state, modelId, mods);
  if (state.resources.data.lt(cost.data) || state.resources.compute.lt(cost.compute)) return state;
  return {
    ...state,
    resources: {
      ...state.resources,
      data: state.resources.data.sub(cost.data),
      compute: state.resources.compute.sub(cost.compute),
    },
    run: { modelSize: modelId, recipe: recipeId, elapsed: 0, duration: def.duration },
  };
}

/** ベンチマークごとの「主に効く要素」による倍率 */
export function benchFactor(
  state: GameState,
  id: BenchmarkId,
  computeRate: number,
  modelIndex: number,
): number {
  switch (benchmarkById[id].factor) {
    case 'computeRate':
      return 1 + 0.2 * Math.log10(1 + computeRate);
    case 'dataVolume':
      return 1 + 0.12 * Math.max(0, state.stats.dataEarned.add(1).log10());
    case 'dataDiversity': {
      const kinds = generators.filter(
        (g) => g.produces === 'data' && (state.generators[g.id] ?? 0) > 0,
      ).length;
      return 1 + 0.25 * kinds;
    }
    case 'dataQuality':
      return 1 + 0.04 * state.upgrades.length;
    case 'architecture':
      return 1 + 0.3 * modelIndex;
    case 'alignment':
      return 1 + balance.alignment.perLog * Math.max(0, state.alignmentSpent.add(1).log10());
  }
}

export function researcherMult(state: GameState, id: BenchmarkId, mods: Modifiers): number {
  const n = state.researchers.assigned[id] ?? 0;
  if (n <= 0) return 1;
  const factor = benchmarkById[id].factor;
  const affinity = factor === 'architecture' || factor === 'alignment' ? 1.5 : 1;
  return (
    1 +
    balance.researchers.power * mods.researcherPower * affinity * n ** balance.researchers.exponent
  );
}

/** 学習1回で各ベンチマークに入る進捗量 */
export function runGains(
  state: GameState,
  mods: Modifiers,
  modelId: string,
  recipeId: string,
  computeRate: number,
): Partial<Record<BenchmarkId, number>> {
  const model = modelSizeById[modelId];
  const recipe = recipeById[recipeId];
  const modelIndex = modelSizes.indexOf(model);
  let gain = model.gain * mods.runGainMult;
  if (!recipe.focus) gain *= mods.balancedGainMult;
  const out: Partial<Record<BenchmarkId, number>> = {};
  for (const b of visibleBenchmarks(mods)) {
    let weight = 1;
    if (recipe.focus) {
      weight =
        recipe.focus === b.id
          ? balance.benchmarks.focusWeight * mods.focusWeightMult
          : balance.benchmarks.offFocusWeight;
    }
    out[b.id] =
      gain *
      weight *
      (mods.benchMult[b.id] ?? 1) *
      benchFactor(state, b.id, computeRate, modelIndex) *
      researcherMult(state, b.id, mods);
  }
  return out;
}

export function failChance(mods: Modifiers): number {
  return Math.min(0.9, balance.training.baseFailChance * mods.failChanceMult);
}

export function completeRun(
  state: GameState,
  mods: Modifiers,
  computeRate: number,
  rng: Rng,
  before: Scores,
): GameState {
  const run = state.run;
  if (!run) return state;
  const failed = rng.next() < failChance(mods);
  const keep = failed ? (mods.owned.has('checkpoint') ? balance.training.checkpointKeep : 0) : 1;
  const gains = runGains(state, mods, run.modelSize, run.recipe, computeRate);
  const progress = { ...state.progress };
  for (const [id, g] of Object.entries(gains) as [BenchmarkId, number][]) {
    progress[id] = (progress[id] ?? 0) + g * keep;
  }
  let next: GameState = {
    ...state,
    run: null,
    progress,
    stats: {
      ...state.stats,
      runs: state.stats.runs + 1,
      failedRuns: state.stats.failedRuns + (failed ? 1 : 0),
    },
    persistent: {
      ...state.persistent,
      lifetime: {
        ...state.persistent.lifetime,
        runs: state.persistent.lifetime.runs + 1,
        failedRuns: state.persistent.lifetime.failedRuns + (failed ? 1 : 0),
      },
    },
  };
  const after = allScores(next);
  const scoreGains: Partial<Record<BenchmarkId, number>> = {};
  for (const id of Object.keys(gains) as BenchmarkId[]) scoreGains[id] = after[id] - before[id];
  next = {
    ...next,
    lastRun: { success: !failed, modelSize: run.modelSize, recipe: run.recipe, scoreGains },
  };
  // 自動連続実行中は失敗のたびにログが埋まらないよう、手動実行時だけ記録する
  if (failed && !isAutomationActive(state, mods, 'autoRun')) {
    next = addLog(next, 'run', keep > 0 ? ja.log.runFailedCheckpoint : ja.log.runFailed);
  } else if (state.persistent.lifetime.runs === 0) {
    next = addLog(next, 'run', ja.log.firstRun, true);
  }
  return next;
}

/** 自動実行時のモデルサイズ・レシピ選択 */
export function chooseAutoRun(
  state: GameState,
  mods: Modifiers,
  scores: Scores,
  autoModel: boolean,
  autoRecipe: boolean,
): { model: string; recipe: string } {
  let model = state.selectedModel;
  if (autoModel) {
    const affordable = modelSizes.filter(
      (m) => isModelUnlocked(state, m) && canAffordRun(state, m.id, mods),
    );
    if (affordable.length > 0) model = affordable[affordable.length - 1].id;
  }
  let recipe = state.selectedRecipe;
  if (autoRecipe) {
    const weakest = [...coreBenchmarks].sort((a, b) => scores[a.id] - scores[b.id])[0];
    const r = recipes.find((x) => x.focus === weakest.id);
    if (r) recipe = r.id;
  }
  return { model, recipe };
}
