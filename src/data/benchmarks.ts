import type { BenchmarkId } from '../game/types';

/**
 * ベンチマークごとに「主に効く要素」。
 * - computeRate: 計算力の毎秒生産量
 * - dataVolume: これまでに集めたデータ総量
 * - dataDiversity: 所持しているデータ収集設備の種類数
 * - dataQuality: 品質系アップグレード(benchMult)のみ
 * - architecture: 研究者の効果が大きい
 * - alignment: 安全性への投資額
 */
export type BenchFactor =
  'computeRate' | 'dataVolume' | 'dataDiversity' | 'dataQuality' | 'architecture' | 'alignment';

export interface BenchmarkDef {
  id: BenchmarkId;
  name: string;
  description: string;
  icon: string;
  factor: BenchFactor;
  factorLabel: string;
  /** スコア50%になる進捗量 */
  difficulty: number;
  humanAverage: number;
  humanTop: number;
  /** AGI 判定に含めない追加ベンチマーク */
  optional?: boolean;
  /** 表示に必要なフラグ */
  requiresFlag?: 'multimodal';
}

export const benchmarks: BenchmarkDef[] = [
  {
    id: 'math',
    name: '算数ドリルベンチ',
    description: '九九から微分方程式まで。電卓は持ち込み禁止。',
    icon: '🧮',
    factor: 'computeRate',
    factorLabel: '計算力',
    difficulty: 5e6,
    humanAverage: 50,
    humanTop: 90,
  },
  {
    id: 'code',
    name: 'バグ退治ベンチ',
    description: '直したバグの数だけ新しいバグが生まれる。',
    icon: '🐛',
    factor: 'dataQuality',
    factorLabel: 'データ品質',
    difficulty: 6.5e6,
    humanAverage: 45,
    humanTop: 88,
  },
  {
    id: 'common',
    name: '一般常識クイズ',
    description: '「ゴミの日はいつ?」など人類最難関の問いが並ぶ。',
    icon: '📚',
    factor: 'dataVolume',
    factorLabel: 'データ量',
    difficulty: 4e6,
    humanAverage: 60,
    humanTop: 92,
  },
  {
    id: 'lang',
    name: '多言語マラソン',
    description: '42言語で「お疲れさまです」を訳し分ける。',
    icon: '🌐',
    factor: 'dataDiversity',
    factorLabel: 'データ多様性',
    difficulty: 5.5e6,
    humanAverage: 40,
    humanTop: 85,
  },
  {
    id: 'reason',
    name: '屁理屈アリーナ',
    description: 'ああ言えばこう言う。論理の殴り合い。',
    icon: '🥊',
    factor: 'architecture',
    factorLabel: '研究者・アーキテクチャ',
    difficulty: 7.5e6,
    humanAverage: 50,
    humanTop: 90,
  },
  {
    id: 'safety',
    name: '安全運転テスト',
    description: '危ない質問をうまくかわせるか。放置すると炎上しやすくなる。',
    icon: '🦺',
    factor: 'alignment',
    factorLabel: '研究者・アライメント投資',
    difficulty: 6e6,
    humanAverage: 55,
    humanTop: 90,
  },
  {
    id: 'vision',
    name: 'お絵描き伝言ゲーム',
    description: 'マルチモーダル解放で追加。AGI判定には含まれないが収益が増える。',
    icon: '🎨',
    factor: 'dataDiversity',
    factorLabel: 'データ多様性',
    difficulty: 1e7,
    humanAverage: 50,
    humanTop: 90,
    optional: true,
    requiresFlag: 'multimodal',
  },
];

export const benchmarkById = Object.fromEntries(benchmarks.map((b) => [b.id, b])) as Record<
  BenchmarkId,
  BenchmarkDef
>;

export const coreBenchmarks = benchmarks.filter((b) => !b.optional);
