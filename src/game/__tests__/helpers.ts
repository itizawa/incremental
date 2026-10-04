import { D } from '../decimal';
import { createInitialState } from '../state';
import type { GameState } from '../types';

export function newGame(): GameState {
  return createInitialState(1_000_000, 42);
}

export function rich(state: GameState, amount = 1e12): GameState {
  return {
    ...state,
    resources: { data: D(amount), compute: D(amount), funds: D(amount) },
  };
}
