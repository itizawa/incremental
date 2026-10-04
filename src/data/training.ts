import type { BenchmarkId } from '../game/types';

export interface ModelSizeDef {
  id: string;
  name: string;
  params: string;
  dataCost: number;
  computeCost: number;
  /** 学習ランの所要時間(秒) */
  duration: number;
  /** 1回の学習で得る進捗の基準量 */
  gain: number;
  unlock?: string;
}

export const modelSizes: ModelSizeDef[] = [
  {
    id: 'small',
    name: '小型',
    params: '7M',
    dataCost: 10,
    computeCost: 5,
    duration: 8,
    gain: 12,
  },
  {
    id: 'medium',
    name: '中型',
    params: '1B',
    dataCost: 600,
    computeCost: 400,
    duration: 20,
    gain: 150,
    unlock: 'model_medium',
  },
  {
    id: 'large',
    name: '大型',
    params: '70B',
    dataCost: 3e4,
    computeCost: 2.5e4,
    duration: 45,
    gain: 2000,
    unlock: 'model_large',
  },
  {
    id: 'huge',
    name: '巨大',
    params: '1T',
    dataCost: 1.5e6,
    computeCost: 1.2e6,
    duration: 90,
    gain: 2.5e4,
    unlock: 'model_huge',
  },
  {
    id: 'giga',
    name: '超巨大',
    params: '100T',
    dataCost: 8e7,
    computeCost: 6e7,
    duration: 180,
    gain: 3.5e5,
    unlock: 'model_giga',
  },
];

export const modelSizeById = Object.fromEntries(modelSizes.map((m) => [m.id, m])) as Record<
  string,
  ModelSizeDef
>;

export interface RecipeDef {
  id: string;
  name: string;
  description: string;
  /** 重点を置くベンチマーク。null はバランス型 */
  focus: BenchmarkId | null;
  requiresFlag?: 'multimodal';
}

export const recipes: RecipeDef[] = [
  {
    id: 'balanced',
    name: 'バランス型',
    description: '何でも少しずつ。迷ったらこれ。',
    focus: null,
  },
  {
    id: 'math',
    name: '数学ドリル漬け',
    description: '計算問題を浴びるように読ませる。',
    focus: 'math',
  },
  {
    id: 'code',
    name: 'コード倉庫まるごと',
    description: 'コメントの「TODO: あとで直す」も全部学習。',
    focus: 'code',
  },
  {
    id: 'common',
    name: '百科事典丸呑み',
    description: '豆知識が増えすぎて会話がうるさくなる。',
    focus: 'common',
  },
  {
    id: 'lang',
    name: '世界の字幕コレクション',
    description: '映画の字幕を42言語ぶん。',
    focus: 'lang',
  },
  {
    id: 'reason',
    name: '深夜の討論番組',
    description: '全員が自分は正しいと思っている。',
    focus: 'reason',
  },
  {
    id: 'safety',
    name: '安全マニュアル朗読会',
    description: '退屈だが大事。炎上予防に。',
    focus: 'safety',
  },
  {
    id: 'vision',
    name: '絵本と画像キャプション',
    description: 'マルチモーダル専用の教材。',
    focus: 'vision',
    requiresFlag: 'multimodal',
  },
];

export const recipeById = Object.fromEntries(recipes.map((r) => [r.id, r])) as Record<
  string,
  RecipeDef
>;
