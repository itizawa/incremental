import { balance } from '../data/balance';
import { generatorById } from '../data/generators';
import { treeNodeById } from '../data/insightTree';
import { upgradeById } from '../data/upgrades';
import type { AutomationFlag, BenchmarkId, Effect, GameState, ResourceId } from './types';

export interface Modifiers {
  genMult: Record<string, number>;
  resourceMult: Record<ResourceId, number>;
  clickMult: number;
  clickAdd: number;
  runGainMult: number;
  runSpeedMult: number;
  runCostMult: number;
  benchMult: Partial<Record<BenchmarkId, number>>;
  focusWeightMult: number;
  balancedGainMult: number;
  failChanceMult: number;
  flameChanceMult: number;
  revenueMult: number;
  /** 受託開発の報酬倍率 */
  contractMult: number;
  researcherCap: number;
  researcherPower: number;
  researcherCostMult: number;
  genCostMult: number;
  offlineHours: number;
  offlineEfficiency: number;
  eventLuck: number;
  startFunds: number;
  insightMult: number;
  /** 所持している自動化フラグ(プレイヤーのオン/オフは含まない) */
  owned: Set<AutomationFlag>;
}

function emptyModifiers(): Modifiers {
  return {
    genMult: {},
    resourceMult: { data: 1, compute: 1, funds: 1 },
    clickMult: 1,
    clickAdd: 0,
    runGainMult: 1,
    runSpeedMult: 1,
    runCostMult: 1,
    benchMult: {},
    focusWeightMult: 1,
    balancedGainMult: 1,
    failChanceMult: 1,
    flameChanceMult: 1,
    revenueMult: 1,
    contractMult: 1,
    researcherCap: 0,
    researcherPower: 1,
    researcherCostMult: 1,
    genCostMult: 1,
    offlineHours: 0,
    offlineEfficiency: 1,
    eventLuck: 0,
    startFunds: 0,
    insightMult: 1,
    owned: new Set(),
  };
}

export function applyEffect(m: Modifiers, e: Effect, times = 1): void {
  if (times <= 0) return;
  switch (e.type) {
    case 'genMult':
      m.genMult[e.id] = (m.genMult[e.id] ?? 1) * e.mult ** times;
      break;
    case 'resourceMult':
      m.resourceMult[e.resource] *= e.mult ** times;
      break;
    case 'clickMult':
      m.clickMult *= e.mult ** times;
      break;
    case 'clickAdd':
      m.clickAdd += e.amount * times;
      break;
    case 'runGainMult':
      m.runGainMult *= e.mult ** times;
      break;
    case 'runSpeedMult':
      m.runSpeedMult *= e.mult ** times;
      break;
    case 'runCostMult':
      m.runCostMult *= e.mult ** times;
      break;
    case 'benchMult':
      m.benchMult[e.bench] = (m.benchMult[e.bench] ?? 1) * e.mult ** times;
      break;
    case 'focusWeightMult':
      m.focusWeightMult *= e.mult ** times;
      break;
    case 'balancedGainMult':
      m.balancedGainMult *= e.mult ** times;
      break;
    case 'failChanceMult':
      m.failChanceMult *= e.mult ** times;
      break;
    case 'flameChanceMult':
      m.flameChanceMult *= e.mult ** times;
      break;
    case 'revenueMult':
      m.revenueMult *= e.mult ** times;
      break;
    case 'contractMult':
      m.contractMult *= e.mult ** times;
      break;
    case 'researcherCap':
      m.researcherCap += e.amount * times;
      break;
    case 'researcherPower':
      m.researcherPower *= e.mult ** times;
      break;
    case 'researcherCostMult':
      m.researcherCostMult *= e.mult ** times;
      break;
    case 'genCostMult':
      m.genCostMult *= e.mult ** times;
      break;
    case 'offlineHours':
      m.offlineHours += e.amount * times;
      break;
    case 'offlineEfficiency':
      m.offlineEfficiency *= e.mult ** times;
      break;
    case 'eventLuck':
      m.eventLuck += e.amount * times;
      break;
    case 'startFunds':
      m.startFunds += e.amount * times;
      break;
    case 'insightMult':
      m.insightMult *= e.mult ** times;
      break;
    case 'flag':
      m.owned.add(e.flag);
      break;
  }
}

/** アップグレード・ひらめきツリー・実績・一時効果・特殊設備から倍率をまとめる */
export function computeModifiers(state: GameState): Modifiers {
  const m = emptyModifiers();
  for (const id of state.upgrades) {
    const def = upgradeById[id];
    if (def) for (const e of def.effects) applyEffect(m, e);
  }
  for (const id of state.persistent.tree) {
    const def = treeNodeById[id];
    if (def) for (const e of def.effects) applyEffect(m, e);
  }
  for (const [id, count] of Object.entries(state.generators)) {
    const def = generatorById[id];
    if (def?.perUnitEffects) for (const e of def.perUnitEffects) applyEffect(m, e, count);
  }
  for (const buff of state.buffs) {
    for (const e of buff.effects) applyEffect(m, e);
  }
  const achievementBonus =
    1 + state.persistent.achievements.length * balance.achievements.bonusPerAchievement;
  m.resourceMult.data *= achievementBonus;
  m.resourceMult.compute *= achievementBonus;
  m.revenueMult *= achievementBonus;
  m.runGainMult *= 1 + state.persistent.totalInsight.toNumber() * balance.insight.runGainPerInsight;
  return m;
}

/** 所持していて、かつプレイヤーがオフにしていない自動化 */
export function isAutomationActive(
  state: GameState,
  mods: Modifiers,
  flag: AutomationFlag,
): boolean {
  return mods.owned.has(flag) && !state.disabledAutomation[flag];
}
