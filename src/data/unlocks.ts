import type { Condition } from '../game/types';

export interface UnlockDef {
  id: string;
  name: string;
  /** 解放時のニュース文 */
  news: string;
  condition: Condition;
}

export const unlocks: UnlockDef[] = [
  {
    id: 'researchers',
    name: '研究者の採用',
    news: '求人票に「GPU使い放題(在庫があれば)」と書いたら応募が殺到。',
    condition: { type: 'runs', gte: 3 },
  },
  {
    id: 'tier2',
    name: 'ティア2設備',
    news: 'ベンチャーキャピタルが「御社のモデル、ちょっと賢いですね」とコメント。',
    condition: { type: 'avgScore', gte: 6 },
  },
  {
    id: 'model_medium',
    name: '中型モデル',
    news: 'パラメータ数が10億を突破。社内で寿司パーティー。',
    condition: { type: 'score', bench: 'common', gte: 12 },
  },
  {
    id: 'alignment',
    name: 'アライメント投資',
    news: '安全性チームが発足。最初の議題は「会議室の椅子の安全性」。',
    condition: { type: 'score', bench: 'safety', gte: 8 },
  },
  {
    id: 'tier3',
    name: 'ティア3設備',
    news: '業界紙「彗星のごとく現れた新興ラボ」と報道。',
    condition: { type: 'score', bench: 'code', gte: 25 },
  },
  {
    id: 'model_large',
    name: '大型モデル',
    news: '大型モデル解禁。サーバー室の温度計が悲鳴を上げる。',
    condition: { type: 'score', bench: 'math', gte: 30 },
  },
  {
    id: 'prestige',
    name: '世代交代',
    news: '「次の世代のモデルはもっとすごい」とCEOが宣言。社員は不安げ。',
    condition: { type: 'score', bench: 'reason', gte: 40 },
  },
  {
    id: 'tier4',
    name: 'ティア4設備',
    news: '合成データと液冷DCの時代へ。湖の魚が引っ越しを検討中。',
    condition: { type: 'score', bench: 'lang', gte: 50 },
  },
  {
    id: 'model_huge',
    name: '巨大モデル',
    news: '1兆パラメータ到達。モデルが自己紹介で3分話すようになった。',
    condition: { type: 'score', bench: 'common', gte: 60 },
  },
  {
    id: 'self_improve',
    name: '自己改善ループ',
    news: 'AIが自分の学習スクリプトにプルリクを出し始めた。レビュー待ち。',
    condition: { type: 'score', bench: 'reason', gte: 70 },
  },
  {
    id: 'model_giga',
    name: '超巨大モデル',
    news: '100兆パラメータ。もはや誰も全体像を把握していない。',
    condition: { type: 'score', bench: 'code', gte: 78 },
  },
];

export const unlockById = Object.fromEntries(unlocks.map((u) => [u.id, u])) as Record<
  string,
  UnlockDef
>;
