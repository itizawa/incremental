import { balance } from '../data/balance';
import { treeNodeById } from '../data/insightTree';
import { D } from './decimal';
import { addLog } from './log';
import { computeModifiers, type Modifiers } from './modifiers';
import { allScores, sumCoreScore, type Scores } from './scores';
import { createGenerationState } from './state';
import type { GameState } from './types';
import { ja } from '../i18n/ja';

export function canPrestige(scores: Scores): boolean {
  return scores[balance.prestige.requiredBench] >= balance.prestige.requiredScore;
}

/** 世代交代で得られるひらめき(収穫逓減) */
export function insightGain(state: GameState, scores: Scores, mods: Modifiers): number {
  if (!canPrestige(scores)) return 0;
  const { insightBase, insightExponent, insightGenDecay } = balance.prestige;
  const sum = sumCoreScore(scores) / 100;
  const genDecay = 1 / (1 + insightGenDecay * (state.persistent.generation - 1));
  return Math.max(
    1,
    Math.floor(insightBase * sum ** insightExponent * genDecay * mods.insightMult),
  );
}

/**
 * 世代交代。データ・計算力・資金・設備・研究者・アップグレード・進捗はリセット。
 * ひらめき・ツリー・実績・統計・AGI 記録は引き継ぐ。
 */
export function prestige(state: GameState): GameState {
  const scores = allScores(state);
  const mods = computeModifiers(state);
  if (!canPrestige(scores)) return state;
  const gain = insightGain(state, scores, mods);
  const persistent = {
    ...state.persistent,
    insight: state.persistent.insight.add(gain),
    totalInsight: state.persistent.totalInsight.add(gain),
    generation: state.persistent.generation + 1,
  };
  const startFunds = balance.start.funds + mods.startFunds;
  let next = createGenerationState(persistent, state.lastUpdate, state.rngSeed, startFunds);
  next = {
    ...next,
    log: state.log,
    logSeq: state.logSeq,
    news: { text: ja.news.newGeneration(persistent.generation), time: state.lastUpdate },
    disabledAutomation: state.disabledAutomation,
  };
  return addLog(next, 'prestige', ja.log.prestige(persistent.generation, gain), true);
}

export function canBuyTreeNode(state: GameState, id: string): boolean {
  const node = treeNodeById[id];
  if (!node || state.persistent.tree.includes(id)) return false;
  if (!node.requires.every((r) => state.persistent.tree.includes(r))) return false;
  return state.persistent.insight.gte(node.cost);
}

export function buyTreeNode(state: GameState, id: string): GameState {
  if (!canBuyTreeNode(state, id)) return state;
  const node = treeNodeById[id];
  return {
    ...state,
    persistent: {
      ...state.persistent,
      insight: state.persistent.insight.sub(D(node.cost)),
      tree: [...state.persistent.tree, id],
    },
  };
}
