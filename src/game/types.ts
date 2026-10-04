import type Decimal from 'break_infinity.js';

export type ResourceId = 'data' | 'compute' | 'funds';
export type BenchmarkId = 'math' | 'code' | 'common' | 'lang' | 'reason' | 'safety' | 'vision';

/** 条件式。解放・アップグレード表示・実績・ニュース・イベントで共通に使う */
export type Condition =
  | { type: 'score'; bench: BenchmarkId; gte: number }
  | { type: 'avgScore'; gte: number }
  | { type: 'minScore'; gte: number }
  | { type: 'resource'; resource: ResourceId; gte: number }
  | { type: 'totalEarned'; resource: ResourceId; gte: number }
  | { type: 'generator'; id: string; gte: number }
  | { type: 'totalGenerators'; gte: number }
  | { type: 'upgrade'; id: string }
  | { type: 'unlock'; id: string }
  | { type: 'tree'; id: string }
  | { type: 'treeCount'; gte: number }
  | { type: 'runs'; gte: number }
  | { type: 'failedRuns'; gte: number }
  | { type: 'clicks'; gte: number }
  | { type: 'researchers'; gte: number }
  | { type: 'generation'; gte: number }
  | { type: 'agi' }
  | { type: 'flames'; gte: number }
  | { type: 'events'; gte: number }
  | { type: 'contracts'; gte: number }
  | { type: 'achievements'; gte: number }
  | { type: 'modelSize'; id: string }
  | { type: 'playTime'; gte: number }
  | { type: 'all'; of: Condition[] }
  | { type: 'any'; of: Condition[] }
  | { type: 'not'; of: Condition };

/** アップグレード・ひらめきツリー・実績で共通の効果 */
export type Effect =
  | { type: 'genMult'; id: string; mult: number }
  | { type: 'resourceMult'; resource: ResourceId; mult: number }
  | { type: 'clickMult'; mult: number }
  | { type: 'clickAdd'; amount: number }
  | { type: 'runGainMult'; mult: number }
  | { type: 'runSpeedMult'; mult: number }
  | { type: 'runCostMult'; mult: number }
  | { type: 'benchMult'; bench: BenchmarkId; mult: number }
  | { type: 'focusWeightMult'; mult: number }
  | { type: 'balancedGainMult'; mult: number }
  | { type: 'failChanceMult'; mult: number }
  | { type: 'flameChanceMult'; mult: number }
  | { type: 'revenueMult'; mult: number }
  | { type: 'contractMult'; mult: number }
  | { type: 'researcherCap'; amount: number }
  | { type: 'researcherPower'; mult: number }
  | { type: 'researcherCostMult'; mult: number }
  | { type: 'genCostMult'; mult: number }
  | { type: 'offlineHours'; amount: number }
  | { type: 'offlineEfficiency'; mult: number }
  | { type: 'eventLuck'; amount: number }
  | { type: 'startFunds'; amount: number }
  | { type: 'insightMult'; mult: number }
  | { type: 'flag'; flag: AutomationFlag };

export type AutomationFlag =
  'autoRun' | 'autoModel' | 'autoRecipe' | 'checkpoint' | 'autoBuy' | 'multimodal' | 'autoContract';

export interface TrainingRun {
  modelSize: string;
  recipe: string;
  /** 経過(学習速度倍率込みの秒) */
  elapsed: number;
  /** 必要な秒数(倍率なし) */
  duration: number;
}

/** 進行中の受託案件 */
export interface ActiveContract {
  id: string;
  /** 経過秒 */
  elapsed: number;
}

export interface RunResult {
  success: boolean;
  modelSize: string;
  recipe: string;
  /** ベンチマークごとのスコア上昇量(ポイント) */
  scoreGains: Partial<Record<BenchmarkId, number>>;
}

export interface Buff {
  id: string;
  label: string;
  effects: Effect[];
  remaining: number;
}

export interface LogEntry {
  id: number;
  time: number;
  kind: 'info' | 'unlock' | 'run' | 'event' | 'achievement' | 'flame' | 'prestige' | 'agi';
  text: string;
}

export interface PendingEvent {
  id: string;
}

export interface AgiRecord {
  /** 初回起動からの実時間(ms) */
  realTimeMs: number;
  /** オンラインでプレイしていた時間(ms) */
  activeTimeMs: number;
  generation: number;
  version: string;
  achievedAt: number;
}

/** 世代交代しても消えないデータ */
export interface PersistentState {
  insight: Decimal;
  totalInsight: Decimal;
  tree: string[];
  achievements: string[];
  /** 完了したチュートリアルのステップ ID */
  tutorial: string[];
  generation: number;
  firstLaunchAt: number;
  activeTimeMs: number;
  firstAgi: AgiRecord | null;
  agiHistory: AgiRecord[];
  lifetime: {
    clicks: number;
    runs: number;
    failedRuns: number;
    flames: number;
    events: number;
    contracts: number;
    dataEarned: Decimal;
    computeEarned: Decimal;
    fundsEarned: Decimal;
    bestScores: Record<string, number>;
  };
}

export interface GameState {
  version: number;
  resources: Record<ResourceId, Decimal>;
  generators: Record<string, number>;
  upgrades: string[];
  unlocks: string[];
  researchers: {
    hired: number;
    assigned: Partial<Record<BenchmarkId, number>>;
  };
  /** ベンチマークごとの学習進捗(スコアの元になる値) */
  progress: Partial<Record<BenchmarkId, number>>;
  alignmentSpent: Decimal;
  selectedModel: string;
  selectedRecipe: string;
  run: TrainingRun | null;
  lastRun: RunResult | null;
  contract: ActiveContract | null;
  /** 最後に受注した案件(自動受注で繰り返す) */
  lastContract: string;
  /** 自動化をプレイヤーがオフにしているもの */
  disabledAutomation: Partial<Record<AutomationFlag, boolean>>;
  buffs: Buff[];
  pendingEvent: PendingEvent | null;
  eventTimer: number;
  eventCooldowns: Record<string, number>;
  news: { text: string; time: number } | null;
  newsTimer: number;
  log: LogEntry[];
  logSeq: number;
  /** 現世代の統計 */
  stats: {
    clicks: number;
    runs: number;
    failedRuns: number;
    flames: number;
    events: number;
    contracts: number;
    dataEarned: Decimal;
    computeEarned: Decimal;
    fundsEarned: Decimal;
    genTime: number;
  };
  persistent: PersistentState;
  rngSeed: number;
  lastUpdate: number;
  /** 直近 tick で発生した通知(UI のトースト用。保存しない) */
  notifications: LogEntry[];
}
