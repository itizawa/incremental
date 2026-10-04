import { balance } from '../data/balance';
import { D, ZERO } from './decimal';
import type { GameState, PersistentState } from './types';
import { SAVE_VERSION } from './version';

export function createPersistent(now: number): PersistentState {
  return {
    insight: ZERO(),
    totalInsight: ZERO(),
    tree: [],
    achievements: [],
    tutorial: [],
    generation: 1,
    firstLaunchAt: now,
    activeTimeMs: 0,
    firstAgi: null,
    agiHistory: [],
    lifetime: {
      clicks: 0,
      runs: 0,
      failedRuns: 0,
      flames: 0,
      events: 0,
      contracts: 0,
      dataEarned: ZERO(),
      computeEarned: ZERO(),
      fundsEarned: ZERO(),
      bestScores: {},
    },
  };
}

export function createGenerationState(
  persistent: PersistentState,
  now: number,
  seed: number,
  startFunds: number = balance.start.funds,
): GameState {
  return {
    version: SAVE_VERSION,
    resources: {
      data: D(balance.start.data),
      compute: D(balance.start.compute),
      funds: D(startFunds),
    },
    generators: {},
    upgrades: [],
    unlocks: [],
    researchers: { hired: 0, assigned: {} },
    progress: {},
    alignmentSpent: ZERO(),
    selectedModel: 'small',
    selectedRecipe: 'balanced',
    run: null,
    lastRun: null,
    contract: null,
    lastContract: '',
    disabledAutomation: {},
    buffs: [],
    pendingEvent: null,
    eventTimer: balance.events.meanInterval,
    eventCooldowns: {},
    news: null,
    newsTimer: 0,
    log: [],
    logSeq: 0,
    stats: {
      clicks: 0,
      runs: 0,
      failedRuns: 0,
      flames: 0,
      events: 0,
      contracts: 0,
      dataEarned: ZERO(),
      computeEarned: ZERO(),
      fundsEarned: ZERO(),
      genTime: 0,
    },
    persistent,
    rngSeed: seed,
    lastUpdate: now,
    notifications: [],
  };
}

export function createInitialState(now: number = Date.now(), seed: number = now): GameState {
  return createGenerationState(createPersistent(now), now, seed | 0);
}
