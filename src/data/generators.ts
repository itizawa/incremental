import type { Effect, ResourceId } from '../game/types';

export interface GeneratorDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: number;
  /** 生産するリソース。null は特殊効果のみの設備 */
  produces: ResourceId | null;
  /** 1台あたりの毎秒生産量 */
  baseProduction: number;
  /** 購入コスト(資金) */
  baseCost: number;
  costGrowth: number;
  /** 解放条件となる unlock の ID。未指定なら最初から購入可能 */
  unlock?: string;
  /** 1台ごとに掛かる効果(特殊設備用) */
  perUnitEffects?: Effect[];
}

export const generators: GeneratorDef[] = [
  {
    id: 'gaming_pc',
    name: '中古ゲーミングPC',
    description: '光るファンが自慢。計算力をちょっとだけ生む。',
    icon: '🖥️',
    tier: 1,
    produces: 'compute',
    baseProduction: 0.5,
    baseCost: 10,
    costGrowth: 1.15,
  },
  {
    id: 'crawler',
    name: 'クロールくん',
    description: 'ネットの海から文章を拾ってくる健気なボット。',
    icon: '🕷️',
    tier: 1,
    produces: 'data',
    baseProduction: 0.6,
    baseCost: 15,
    costGrowth: 1.15,
  },
  {
    id: 'api_endpoint',
    name: 'お試しAPI',
    description: 'モデルを有料公開。賢いほど儲かる。',
    icon: '🔌',
    tier: 1,
    produces: 'funds',
    baseProduction: 0.25,
    baseCost: 25,
    costGrowth: 1.17,
  },
  {
    id: 'annotators',
    name: '深夜のアノテーター部隊',
    description: 'エナジードリンクを燃料に高品質ラベルを量産。',
    icon: '🧑‍💻',
    tier: 2,
    produces: 'data',
    baseProduction: 5,
    baseCost: 300,
    costGrowth: 1.15,
    unlock: 'tier2',
  },
  {
    id: 'gpu_rack',
    name: 'GPUラック',
    description: '入荷待ち3ヶ月。届いた日は社内がお祭り。',
    icon: '🗄️',
    tier: 2,
    produces: 'compute',
    baseProduction: 5,
    baseCost: 400,
    costGrowth: 1.15,
    unlock: 'tier2',
  },
  {
    id: 'enterprise',
    name: '法人プラン営業部',
    description: '「御社のDXを加速」が口癖。',
    icon: '💼',
    tier: 2,
    produces: 'funds',
    baseProduction: 3,
    baseCost: 1500,
    costGrowth: 1.17,
    unlock: 'tier2',
  },
  {
    id: 'scraper_farm',
    name: '掲示板まとめスクレイパー',
    description: '玉石混交。石の方が多い。',
    icon: '📜',
    tier: 3,
    produces: 'data',
    baseProduction: 60,
    baseCost: 2.5e4,
    costGrowth: 1.15,
    unlock: 'tier3',
  },
  {
    id: 'datacenter',
    name: 'データセンター',
    description: '電気代の請求書が分厚い。',
    icon: '🏢',
    tier: 3,
    produces: 'compute',
    baseProduction: 70,
    baseCost: 4e4,
    costGrowth: 1.15,
    unlock: 'tier3',
  },
  {
    id: 'app_store',
    name: 'AIアプリ乱立ストア',
    description: '中身は全部同じモデル。',
    icon: '📱',
    tier: 3,
    produces: 'funds',
    baseProduction: 40,
    baseCost: 1.2e5,
    costGrowth: 1.17,
    unlock: 'tier3',
  },
  {
    id: 'synth_data',
    name: '合成データ工場',
    description: 'AIがAIのための教材を書く。たまに自分の黒歴史も混ざる。',
    icon: '🏭',
    tier: 4,
    produces: 'data',
    baseProduction: 900,
    baseCost: 3e6,
    costGrowth: 1.15,
    unlock: 'tier4',
  },
  {
    id: 'mega_dc',
    name: '湖畔の液冷メガDC',
    description: '湖の水温が1度上がったと地元で話題。',
    icon: '🌊',
    tier: 4,
    produces: 'compute',
    baseProduction: 1100,
    baseCost: 5e6,
    costGrowth: 1.15,
    unlock: 'tier4',
  },
  {
    id: 'self_improve',
    name: '自己改善ループ',
    description: 'AIがAI開発を手伝う。1台ごとに学習成果+15%・学習速度+5%。',
    icon: '♾️',
    tier: 5,
    produces: null,
    baseProduction: 0,
    baseCost: 5e8,
    costGrowth: 1.5,
    unlock: 'self_improve',
    perUnitEffects: [
      { type: 'runGainMult', mult: 1.15 },
      { type: 'runSpeedMult', mult: 1.05 },
    ],
  },
];

export const generatorById: Record<string, GeneratorDef> = Object.fromEntries(
  generators.map((g) => [g.id, g]),
);
