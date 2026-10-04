import { tutorialSteps, type TutorialStepDef, type UiFeature } from '../data/tutorial';
import { evaluate, type EvalContext } from './conditions';
import { addLog } from './log';
import type { GameState } from './types';

/** 次に進めるべきチュートリアルのステップ。すべて完了していれば null */
export function currentTutorialStep(state: GameState): TutorialStepDef | null {
  return tutorialSteps.find((s) => !state.persistent.tutorial.includes(s.id)) ?? null;
}

export function isTutorialDone(state: GameState): boolean {
  return currentTutorialStep(state) === null;
}

/** チュートリアルで段階的に見せる UI 要素が表示可能か */
export function isFeatureVisible(state: GameState, feature: UiFeature): boolean {
  const done = state.persistent.tutorial;
  return tutorialSteps.some((s) => done.includes(s.id) && s.reveals.includes(feature));
}

function completeStep(state: GameState, step: TutorialStepDef): GameState {
  const next: GameState = {
    ...state,
    persistent: { ...state.persistent, tutorial: [...state.persistent.tutorial, step.id] },
  };
  return addLog(next, 'unlock', step.doneText, true);
}

/** 条件を満たしたステップを順番に完了させる */
export function checkTutorial(state: GameState, ctx: EvalContext): GameState {
  let next = state;
  for (let step = currentTutorialStep(next); step; step = currentTutorialStep(next)) {
    if (!evaluate(step.done, { ...ctx, state: next })) break;
    next = completeStep(next, step);
  }
  return next;
}

/** チュートリアルを飛ばして全機能を表示する */
export function skipTutorial(state: GameState): GameState {
  if (isTutorialDone(state)) return state;
  return {
    ...state,
    persistent: { ...state.persistent, tutorial: tutorialSteps.map((s) => s.id) },
  };
}
