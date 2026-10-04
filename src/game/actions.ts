import { balance } from '../data/balance';
import { benchmarks } from '../data/benchmarks';
import { modelSizeById } from '../data/training';
import { upgradeById, upgrades, type UpgradeDef } from '../data/upgrades';
import { evaluate } from './conditions';
import { D, Decimal } from './decimal';
import { addResources, clickAmount, productionRates } from './economy';
import { resolveEvent as resolveEventInner } from './events';
import { computeModifiers, type Modifiers } from './modifiers';
import { allScores } from './scores';
import { isModelUnlocked, isRecipeAvailable, startRun as startRunInner } from './training';
import type { AutomationFlag, BenchmarkId, GameState } from './types';

/** 手動データ収集 */
export function collectData(state: GameState): GameState {
  const mods = computeModifiers(state);
  const scores = allScores(state);
  const rates = productionRates(state, mods, scores);
  const next = addResources(state, { data: clickAmount(mods, rates) });
  return {
    ...next,
    stats: { ...next.stats, clicks: next.stats.clicks + 1 },
    persistent: {
      ...next.persistent,
      lifetime: { ...next.persistent.lifetime, clicks: next.persistent.lifetime.clicks + 1 },
    },
  };
}

export function startRun(state: GameState): GameState {
  return startRunInner(state, computeModifiers(state));
}

export function selectModel(state: GameState, id: string): GameState {
  const def = modelSizeById[id];
  if (!def || !isModelUnlocked(state, def)) return state;
  return { ...state, selectedModel: id };
}

export function selectRecipe(state: GameState, id: string): GameState {
  if (!isRecipeAvailable(id, computeModifiers(state))) return state;
  return { ...state, selectedRecipe: id };
}

export function setAutomation(state: GameState, flag: AutomationFlag, enabled: boolean): GameState {
  return { ...state, disabledAutomation: { ...state.disabledAutomation, [flag]: !enabled } };
}

// --- アップグレード ---

export function isUpgradeVisible(state: GameState, def: UpgradeDef): boolean {
  if (state.upgrades.includes(def.id)) return false;
  if (def.requires && !evaluate(def.requires, { state, scores: allScores(state) })) return false;
  return true;
}

export function isUpgradeBlocked(state: GameState, def: UpgradeDef): boolean {
  if (!def.exclusiveGroup) return false;
  return state.upgrades.some((id) => upgradeById[id]?.exclusiveGroup === def.exclusiveGroup);
}

export function visibleUpgrades(state: GameState): UpgradeDef[] {
  const scores = allScores(state);
  return upgrades.filter(
    (u) =>
      !state.upgrades.includes(u.id) &&
      !isUpgradeBlocked(state, u) &&
      (!u.requires || evaluate(u.requires, { state, scores })),
  );
}

export function buyUpgrade(state: GameState, id: string): GameState {
  const def = upgradeById[id];
  if (!def || !isUpgradeVisible(state, def) || isUpgradeBlocked(state, def)) return state;
  const have = state.resources[def.costResource];
  if (have.lt(def.cost)) return state;
  return {
    ...state,
    resources: { ...state.resources, [def.costResource]: have.sub(def.cost) },
    upgrades: [...state.upgrades, id],
  };
}

// --- 研究者 ---

export function researcherCap(mods: Modifiers): number {
  return balance.researchers.baseCap + mods.researcherCap;
}

export function researcherCost(state: GameState, mods: Modifiers): Decimal {
  return D(balance.researchers.costGrowth)
    .pow(state.researchers.hired)
    .mul(balance.researchers.baseCost * mods.researcherCostMult);
}

export function assignedTotal(state: GameState): number {
  return Object.values(state.researchers.assigned).reduce((a, b) => a + (b ?? 0), 0);
}

export function hireResearcher(state: GameState): GameState {
  if (!state.unlocks.includes('researchers')) return state;
  const mods = computeModifiers(state);
  if (state.researchers.hired >= researcherCap(mods)) return state;
  const cost = researcherCost(state, mods);
  if (state.resources.funds.lt(cost)) return state;
  return {
    ...state,
    resources: { ...state.resources, funds: state.resources.funds.sub(cost) },
    researchers: { ...state.researchers, hired: state.researchers.hired + 1 },
  };
}

/** 研究者の割り当て変更(コストなし) */
export function assignResearcher(state: GameState, bench: BenchmarkId, delta: number): GameState {
  if (!benchmarks.some((b) => b.id === bench)) return state;
  const current = state.researchers.assigned[bench] ?? 0;
  const free = state.researchers.hired - assignedTotal(state);
  const change = Math.max(-current, Math.min(delta, free));
  if (change === 0) return state;
  return {
    ...state,
    researchers: {
      ...state.researchers,
      assigned: { ...state.researchers.assigned, [bench]: current + change },
    },
  };
}

// --- アライメント投資 ---

export function alignmentInvestAmount(state: GameState): Decimal {
  return state.resources.funds.mul(balance.alignment.investFraction).floor();
}

export function investAlignment(state: GameState): GameState {
  if (!state.unlocks.includes('alignment')) return state;
  const amount = alignmentInvestAmount(state);
  if (amount.lte(0)) return state;
  return {
    ...state,
    resources: { ...state.resources, funds: state.resources.funds.sub(amount) },
    alignmentSpent: state.alignmentSpent.add(amount),
  };
}

// --- イベント ---

export function resolveEvent(state: GameState, choice: number): GameState {
  const mods = computeModifiers(state);
  const rates = productionRates(state, mods, allScores(state));
  return resolveEventInner(state, choice, rates, mods);
}
