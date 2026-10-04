import { balance } from '../data/balance';
import { contractById, contracts, type ContractDef } from '../data/contracts';
import { ja } from '../i18n/ja';
import { formatNumber } from '../utils/format';
import { evaluate } from './conditions';
import { addResources, type Rates } from './economy';
import { addLog } from './log';
import { isAutomationActive, type Modifiers } from './modifiers';
import type { Scores } from './scores';
import type { GameState } from './types';

export function isContractAvailable(state: GameState, def: ContractDef, scores: Scores): boolean {
  return !def.requires || evaluate(def.requires, { state, scores });
}

export function availableContracts(state: GameState, scores: Scores): ContractDef[] {
  return contracts.filter((c) => isContractAvailable(state, c, scores));
}

export function canAffordContract(state: GameState, def: ContractDef): boolean {
  return state.resources.data.gte(def.dataCost) && state.resources.compute.gte(def.computeCost);
}

/** 担当ベンチマークのスコアによる報酬倍率 */
export function contractQuality(def: ContractDef, scores: Scores): number {
  return 1 + (scores[def.bench] ?? 0) * balance.contracts.qualityPerScore;
}

/** 納品時の報酬(資金) */
export function contractReward(
  def: ContractDef,
  mods: Modifiers,
  scores: Scores,
  rates: Rates,
): number {
  return (
    (def.reward * mods.revenueMult * contractQuality(def, scores) +
      rates.funds * def.duration * balance.contracts.incomeShare) *
    mods.contractMult
  );
}

/** 案件を受注する(データ・計算力を前払いで消費)。進行中の案件があれば何もしない */
export function startContract(state: GameState, id: string, scores: Scores): GameState {
  const def = contractById[id];
  if (!def || state.contract) return state;
  if (!isContractAvailable(state, def, scores) || !canAffordContract(state, def)) return state;
  return {
    ...state,
    resources: {
      ...state.resources,
      data: state.resources.data.sub(def.dataCost),
      compute: state.resources.compute.sub(def.computeCost),
    },
    contract: { id, elapsed: 0 },
    lastContract: id,
  };
}

/** 「手伝う」: 進行中の案件を少し進める(納品は次の tick) */
export function workOnContract(state: GameState): GameState {
  if (!state.contract) return state;
  const def = contractById[state.contract.id];
  if (!def) return state;
  const elapsed = Math.min(def.duration, state.contract.elapsed + balance.contracts.workSeconds);
  return { ...state, contract: { ...state.contract, elapsed } };
}

function completeContract(
  state: GameState,
  def: ContractDef,
  mods: Modifiers,
  scores: Scores,
  rates: Rates,
): GameState {
  const reward = contractReward(def, mods, scores, rates);
  let next = addResources(state, { funds: reward });
  next = {
    ...next,
    contract: null,
    stats: { ...next.stats, contracts: next.stats.contracts + 1 },
    persistent: {
      ...next.persistent,
      lifetime: { ...next.persistent.lifetime, contracts: next.persistent.lifetime.contracts + 1 },
    },
  };
  return addLog(next, 'info', ja.contracts.done(def.icon, def.name, formatNumber(reward)));
}

/** 案件の進行と納品。自動受注があれば同じ案件を受け直す */
export function updateContracts(
  state: GameState,
  dt: number,
  mods: Modifiers,
  scores: Scores,
  rates: Rates,
): GameState {
  let next = state;
  let remaining = dt;
  for (let i = 0; i < balance.contracts.maxPerTick; i++) {
    if (!next.contract) {
      if (!next.lastContract || !isAutomationActive(next, mods, 'autoContract')) break;
      const restarted = startContract(next, next.lastContract, scores);
      if (restarted === next) break;
      next = restarted;
    }
    const contract = next.contract;
    if (!contract) break;
    const def = contractById[contract.id];
    if (!def) return { ...next, contract: null };
    const need = def.duration - contract.elapsed;
    if (remaining < need) {
      next = { ...next, contract: { ...contract, elapsed: contract.elapsed + remaining } };
      break;
    }
    remaining -= need;
    next = completeContract(next, def, mods, scores, rates);
  }
  return next;
}
