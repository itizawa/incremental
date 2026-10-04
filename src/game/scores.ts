import { balance } from '../data/balance';
import { benchmarkById, benchmarks, coreBenchmarks, type BenchmarkDef } from '../data/benchmarks';
import type { Modifiers } from './modifiers';
import type { BenchmarkId, GameState } from './types';

/** 世代による難易度倍率 */
export function difficultyScale(generation: number): number {
  return balance.prestige.difficultyGrowth ** (generation - 1);
}

export function benchDifficulty(state: GameState, id: BenchmarkId): number {
  return benchmarkById[id].difficulty * difficultyScale(state.persistent.generation);
}

/** 進捗量からスコア(0〜100)へ。収穫逓減カーブ */
export function scoreFromProgress(progress: number, difficulty: number): number {
  if (progress <= 0) return 0;
  const k = balance.benchmarks.curveExponent;
  const pk = progress ** k;
  return (100 * pk) / (pk + difficulty ** k);
}

/** スコアに必要な進捗量(scoreFromProgress の逆関数) */
export function progressForScore(score: number, difficulty: number): number {
  if (score <= 0) return 0;
  if (score >= 100) return Infinity;
  const k = balance.benchmarks.curveExponent;
  const ratio = score / (100 - score);
  return difficulty * ratio ** (1 / k);
}

export function benchScore(state: GameState, id: BenchmarkId): number {
  return scoreFromProgress(state.progress[id] ?? 0, benchDifficulty(state, id));
}

export function visibleBenchmarks(mods: Modifiers): BenchmarkDef[] {
  return benchmarks.filter((b) => !b.requiresFlag || mods.owned.has(b.requiresFlag));
}

export type Scores = Record<BenchmarkId, number>;

export function allScores(state: GameState): Scores {
  const out = {} as Scores;
  for (const b of benchmarks) out[b.id] = benchScore(state, b.id);
  return out;
}

export function averageCoreScore(scores: Scores): number {
  return coreBenchmarks.reduce((s, b) => s + scores[b.id], 0) / coreBenchmarks.length;
}

export function minCoreScore(scores: Scores): number {
  return Math.min(...coreBenchmarks.map((b) => scores[b.id]));
}

export function sumCoreScore(scores: Scores): number {
  return coreBenchmarks.reduce((s, b) => s + scores[b.id], 0);
}

/** 全コアベンチマークで人間トップ超え */
export function isAgi(scores: Scores): boolean {
  return coreBenchmarks.every((b) => scores[b.id] >= b.humanTop);
}
