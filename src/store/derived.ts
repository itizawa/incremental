import { useMemo } from 'react';
import { productionRates } from '../game/economy';
import { computeModifiers } from '../game/modifiers';
import { allScores } from '../game/scores';
import type { GameState } from '../game/types';
import { useGameStore } from './gameStore';

export function derive(game: GameState) {
  const mods = computeModifiers(game);
  const scores = allScores(game);
  const rates = productionRates(game, mods, scores);
  return { mods, scores, rates };
}

/** 現在の状態から倍率・スコア・生産量を計算する */
export function useDerived() {
  const game = useGameStore((s) => s.game);
  return useMemo(() => ({ game, ...derive(game) }), [game]);
}

export function useFormat() {
  return useGameStore((s) => s.settings.numberFormat);
}
