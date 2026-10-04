import { balance } from '../data/balance';
import { generatorById, generators, type GeneratorDef } from '../data/generators';
import { D, Decimal } from './decimal';
import type { Modifiers } from './modifiers';
import { averageCoreScore, type Scores } from './scores';
import type { GameState, ResourceId } from './types';

export type Rates = Record<ResourceId, number>;

export function isGeneratorUnlocked(state: GameState, def: GeneratorDef): boolean {
  return !def.unlock || state.unlocks.includes(def.unlock);
}

/** 収益の品質倍率(モデルが賢いほど儲かる) */
export function revenueQuality(scores: Scores): number {
  const vision = scores.vision ?? 0;
  return (1 + averageCoreScore(scores) * balance.revenue.perScore) * (1 + vision / 100);
}

export function generatorProduction(
  def: GeneratorDef,
  count: number,
  mods: Modifiers,
  scores: Scores,
): number {
  if (!def.produces || count <= 0) return 0;
  let v = def.baseProduction * count * (mods.genMult[def.id] ?? 1);
  if (def.produces === 'funds') v *= mods.revenueMult * revenueQuality(scores);
  else v *= mods.resourceMult[def.produces];
  return v;
}

/** 学習済みモデルの API 収益 */
export function modelRevenue(mods: Modifiers, scores: Scores): number {
  return (
    balance.revenue.capabilityRevenue *
    averageCoreScore(scores) *
    mods.revenueMult *
    (1 + (scores.vision ?? 0) / 100)
  );
}

export function productionRates(state: GameState, mods: Modifiers, scores: Scores): Rates {
  const rates: Rates = { data: 0, compute: 0, funds: 0 };
  for (const def of generators) {
    const count = state.generators[def.id] ?? 0;
    if (def.produces) rates[def.produces] += generatorProduction(def, count, mods, scores);
  }
  rates.funds += modelRevenue(mods, scores);
  return rates;
}

export function clickAmount(mods: Modifiers, rates: Rates): number {
  return (
    (balance.click.baseData + mods.clickAdd) * mods.clickMult * mods.resourceMult.data +
    rates.data * balance.click.fractionOfDps
  );
}

export function generatorCost(def: GeneratorDef, owned: number, mods: Modifiers): Decimal {
  return D(def.costGrowth)
    .pow(owned)
    .mul(def.baseCost * mods.genCostMult);
}

/** amount 台まとめ買いの総コスト */
export function generatorCostBulk(
  def: GeneratorDef,
  owned: number,
  amount: number,
  mods: Modifiers,
): Decimal {
  if (amount <= 0) return D(0);
  const r = def.costGrowth;
  // 等比数列の和: first * (r^n - 1) / (r - 1)
  return generatorCost(def, owned, mods).mul((r ** amount - 1) / (r - 1));
}

export function maxAffordable(def: GeneratorDef, owned: number, funds: Decimal, mods: Modifiers) {
  const first = generatorCost(def, owned, mods);
  if (funds.lt(first)) return 0;
  const r = def.costGrowth;
  const n = Math.floor(
    Math.log10(
      funds
        .div(first)
        .mul(r - 1)
        .add(1)
        .toNumber(),
    ) / Math.log10(r),
  );
  return Math.max(0, n);
}

export function buyGenerator(
  state: GameState,
  id: string,
  mods: Modifiers,
  amount: number | 'max' = 1,
): GameState {
  const def = generatorById[id];
  if (!def || !isGeneratorUnlocked(state, def)) return state;
  const owned = state.generators[id] ?? 0;
  const n = amount === 'max' ? maxAffordable(def, owned, state.resources.funds, mods) : amount;
  if (n <= 0) return state;
  const cost = generatorCostBulk(def, owned, n, mods);
  if (state.resources.funds.lt(cost)) return state;
  return {
    ...state,
    resources: { ...state.resources, funds: state.resources.funds.sub(cost) },
    generators: { ...state.generators, [id]: owned + n },
  };
}

export function addResources(
  state: GameState,
  delta: Partial<Record<ResourceId, number | Decimal>>,
) {
  const resources = { ...state.resources };
  const stats = { ...state.stats };
  const lifetime = { ...state.persistent.lifetime };
  for (const [key, value] of Object.entries(delta) as [ResourceId, number | Decimal][]) {
    const v = D(value);
    resources[key] = Decimal.max(resources[key].add(v), 0);
    if (v.gt(0)) {
      const earnedKey = `${key}Earned` as const;
      stats[earnedKey] = stats[earnedKey].add(v);
      lifetime[earnedKey] = lifetime[earnedKey].add(v);
    }
  }
  return { ...state, resources, stats, persistent: { ...state.persistent, lifetime } };
}
