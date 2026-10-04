import type { Effect } from '../game/types';

export interface TreeNodeDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: number;
  /** 前提ノード(すべて取得済みが必要) */
  requires: string[];
  effects: Effect[];
  /** 表示上の列(0〜3) */
  column: number;
}

export const insightTree: TreeNodeDef[] = [
  // 列0: 生産
  {
    id: 'legacy_crawlers',
    name: '先代のクローラー',
    description: 'データ生産2倍。',
    icon: '🕸️',
    cost: 1,
    requires: [],
    column: 0,
    effects: [{ type: 'resourceMult', resource: 'data', mult: 2 }],
  },
  {
    id: 'legacy_gpus',
    name: '先代のGPU',
    description: '計算力生産2倍。',
    icon: '🔥',
    cost: 2,
    requires: ['legacy_crawlers'],
    column: 0,
    effects: [{ type: 'resourceMult', resource: 'compute', mult: 2 }],
  },
  {
    id: 'brand_power',
    name: 'ブランド力',
    description: '全収益2倍。',
    icon: '✨',
    cost: 3,
    requires: ['legacy_gpus'],
    column: 0,
    effects: [{ type: 'revenueMult', mult: 2 }],
  },
  {
    id: 'seed_money',
    name: 'シード資金',
    description: '世代交代後に資金500で開始。',
    icon: '🌱',
    cost: 2,
    requires: ['legacy_crawlers'],
    column: 0,
    effects: [{ type: 'startFunds', amount: 500 }],
  },
  {
    id: 'cheap_hardware',
    name: '型落ち特価',
    description: '設備コスト-20%。',
    icon: '🏷️',
    cost: 5,
    requires: ['brand_power'],
    column: 0,
    effects: [{ type: 'genCostMult', mult: 0.8 }],
  },
  {
    id: 'industrial_scale',
    name: '産業規模',
    description: '全リソース生産3倍。',
    icon: '🏗️',
    cost: 15,
    requires: ['cheap_hardware'],
    column: 0,
    effects: [
      { type: 'resourceMult', resource: 'data', mult: 3 },
      { type: 'resourceMult', resource: 'compute', mult: 3 },
      { type: 'revenueMult', mult: 3 },
    ],
  },
  // 列1: 学習
  {
    id: 'muscle_memory',
    name: '学習の勘',
    description: '学習成果2倍。',
    icon: '💪',
    cost: 1,
    requires: [],
    column: 1,
    effects: [{ type: 'runGainMult', mult: 2 }],
  },
  {
    id: 'remember_scripts',
    name: 'スクリプトは残しておいた',
    description: '自動再学習スクリプトを最初から所持。',
    icon: '📝',
    cost: 2,
    requires: ['muscle_memory'],
    column: 1,
    effects: [{ type: 'flag', flag: 'autoRun' }],
  },
  {
    id: 'efficient_training',
    name: '効率的な学習',
    description: '学習コスト-40%。',
    icon: '📉',
    cost: 3,
    requires: ['muscle_memory'],
    column: 1,
    effects: [{ type: 'runCostMult', mult: 0.6 }],
  },
  {
    id: 'fast_iteration',
    name: '高速イテレーション',
    description: '学習速度2倍。',
    icon: '⏩',
    cost: 4,
    requires: ['efficient_training'],
    column: 1,
    effects: [{ type: 'runSpeedMult', mult: 2 }],
  },
  {
    id: 'stable_training',
    name: '安定した学習',
    description: '学習失敗率-75%、失敗時も成果の半分を保持。',
    icon: '🧘',
    cost: 4,
    requires: ['remember_scripts'],
    column: 1,
    effects: [
      { type: 'failChanceMult', mult: 0.25 },
      { type: 'flag', flag: 'checkpoint' },
    ],
  },
  {
    id: 'deep_insight',
    name: '深いひらめき',
    description: '学習成果5倍。',
    icon: '🧠',
    cost: 20,
    requires: ['fast_iteration', 'stable_training'],
    column: 1,
    effects: [{ type: 'runGainMult', mult: 5 }],
  },
  // 列2: 研究者・イベント
  {
    id: 'alumni_network',
    name: 'OB/OGネットワーク',
    description: '研究者の上限+3。',
    icon: '🤝',
    cost: 2,
    requires: [],
    column: 2,
    effects: [{ type: 'researcherCap', amount: 3 }],
  },
  {
    id: 'mentorship',
    name: 'メンター制度',
    description: '研究者の効果2倍、雇用コスト-30%。',
    icon: '🎓',
    cost: 4,
    requires: ['alumni_network'],
    column: 2,
    effects: [
      { type: 'researcherPower', mult: 2 },
      { type: 'researcherCostMult', mult: 0.7 },
    ],
  },
  {
    id: 'pr_team',
    name: '広報のプロ',
    description: 'イベントで良い結果が出やすくなる。炎上確率-30%。',
    icon: '📣',
    cost: 3,
    requires: ['alumni_network'],
    column: 2,
    effects: [
      { type: 'eventLuck', amount: 0.15 },
      { type: 'flameChanceMult', mult: 0.7 },
    ],
  },
  {
    id: 'lucky_charm',
    name: '縁起物のGPU',
    description: 'イベントでさらに良い結果が出やすくなる。',
    icon: '🍀',
    cost: 6,
    requires: ['pr_team'],
    column: 2,
    effects: [{ type: 'eventLuck', amount: 0.15 }],
  },
  {
    id: 'multimodal',
    name: 'マルチモーダル',
    description: '新ベンチマーク「お絵描き伝言ゲーム」を解放。スコアに応じて収益が増える。',
    icon: '🎨',
    cost: 8,
    requires: ['mentorship'],
    column: 2,
    effects: [{ type: 'flag', flag: 'multimodal' }],
  },
  // 列3: 放置・メタ
  {
    id: 'night_shift',
    name: '夜勤体制',
    description: 'オフライン進行の上限+12時間。',
    icon: '🌙',
    cost: 1,
    requires: [],
    column: 3,
    effects: [{ type: 'offlineHours', amount: 12 }],
  },
  {
    id: 'weekend_shift',
    name: '週末も稼働',
    description: 'オフライン進行の上限+24時間。',
    icon: '📅',
    cost: 3,
    requires: ['night_shift'],
    column: 3,
    effects: [{ type: 'offlineHours', amount: 24 }],
  },
  {
    id: 'vacation_mode',
    name: '長期休暇モード',
    description: 'オフライン進行の上限+24時間(最大72時間)。',
    icon: '🏖️',
    cost: 6,
    requires: ['weekend_shift'],
    column: 3,
    effects: [{ type: 'offlineHours', amount: 24 }],
  },
  {
    id: 'auto_procurement',
    name: '自動調達',
    description: '一番安い設備を自動で購入する(設定でオン/オフ)。',
    icon: '🛒',
    cost: 5,
    requires: ['night_shift'],
    column: 3,
    effects: [{ type: 'flag', flag: 'autoBuy' }],
  },
  {
    id: 'philosophy',
    name: '哲学の時間',
    description: '世代交代で得るひらめき1.5倍。',
    icon: '🤔',
    cost: 5,
    requires: ['weekend_shift'],
    column: 3,
    effects: [{ type: 'insightMult', mult: 1.5 }],
  },
];

export const treeNodeById = Object.fromEntries(insightTree.map((n) => [n.id, n])) as Record<
  string,
  TreeNodeDef
>;
