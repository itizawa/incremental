import { averageCoreScore, minCoreScore, type Scores } from './scores';
import type { Condition, GameState } from './types';

export interface EvalContext {
  state: GameState;
  scores: Scores;
}

export function evaluate(cond: Condition, ctx: EvalContext): boolean {
  const { state, scores } = ctx;
  const p = state.persistent;
  switch (cond.type) {
    case 'score':
      return scores[cond.bench] >= cond.gte;
    case 'avgScore':
      return averageCoreScore(scores) >= cond.gte;
    case 'minScore':
      return minCoreScore(scores) >= cond.gte;
    case 'resource':
      return state.resources[cond.resource].gte(cond.gte);
    case 'totalEarned':
      return p.lifetime[`${cond.resource}Earned`].gte(cond.gte);
    case 'generator':
      return (state.generators[cond.id] ?? 0) >= cond.gte;
    case 'totalGenerators':
      return Object.values(state.generators).reduce((a, b) => a + b, 0) >= cond.gte;
    case 'upgrade':
      return state.upgrades.includes(cond.id);
    case 'unlock':
      return state.unlocks.includes(cond.id);
    case 'tree':
      return p.tree.includes(cond.id);
    case 'treeCount':
      return p.tree.length >= cond.gte;
    case 'runs':
      return p.lifetime.runs >= cond.gte;
    case 'failedRuns':
      return p.lifetime.failedRuns >= cond.gte;
    case 'clicks':
      return p.lifetime.clicks >= cond.gte;
    case 'researchers':
      return state.researchers.hired >= cond.gte;
    case 'generation':
      return p.generation >= cond.gte;
    case 'agi':
      return p.firstAgi !== null;
    case 'flames':
      return p.lifetime.flames >= cond.gte;
    case 'events':
      return p.lifetime.events >= cond.gte;
    case 'contracts':
      return p.lifetime.contracts >= cond.gte;
    case 'achievements':
      return p.achievements.length >= cond.gte;
    case 'modelSize':
      return state.selectedModel === cond.id;
    case 'playTime':
      return p.activeTimeMs / 1000 >= cond.gte;
    case 'all':
      return cond.of.every((c) => evaluate(c, ctx));
    case 'any':
      return cond.of.some((c) => evaluate(c, ctx));
    case 'not':
      return !evaluate(cond.of, ctx);
  }
}
