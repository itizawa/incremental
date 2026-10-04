import type { BenchmarkId, Condition } from '../game/types';

export interface ContractDef {
  id: string;
  /** 依頼主(パロディ) */
  client: string;
  name: string;
  description: string;
  icon: string;
  /** 報酬の品質倍率に効くベンチマーク */
  bench: BenchmarkId;
  /** 納期(秒) */
  duration: number;
  /** 基本報酬(資金) */
  reward: number;
  /** 受注時に消費するデータ */
  dataCost: number;
  /** 受注時に消費する計算力 */
  computeCost: number;
  /** 表示・受注に必要な条件。未指定なら最初から受けられる */
  requires?: Condition;
}

/** 受託開発の案件。下に行くほど大型で、モデルの実力が必要 */
export const contracts: ContractDef[] = [
  {
    id: 'flyer',
    client: 'ひまわり商店街',
    name: '大売り出しチラシの文面',
    description: '「とにかく元気よく」とだけ指示された。',
    icon: '🗞️',
    bench: 'lang',
    duration: 20,
    reward: 15,
    dataCost: 10,
    computeCost: 0,
  },
  {
    id: 'faq_bot',
    client: 'ジャングル通販',
    name: 'よくある質問ボット',
    description: '9割の質問は「届かない」。残り1割は「届いた」。',
    icon: '🤖',
    bench: 'common',
    duration: 45,
    reward: 120,
    dataCost: 40,
    computeCost: 20,
    requires: { type: 'runs', gte: 2 },
  },
  {
    id: 'excel_macro',
    client: '老舗メーカー総務部',
    name: '謎のExcelマクロ解読',
    description: '作者は10年前に退職。コメントは「触るな」のみ。',
    icon: '📊',
    bench: 'code',
    duration: 90,
    reward: 1500,
    dataCost: 200,
    computeCost: 300,
    requires: { type: 'score', bench: 'code', gte: 10 },
  },
  {
    id: 'minutes',
    client: 'とある市役所',
    name: '議事録の要約',
    description: '3時間の会議の結論は「継続審議」。',
    icon: '🏛️',
    bench: 'lang',
    duration: 180,
    reward: 2e4,
    dataCost: 5000,
    computeCost: 3000,
    requires: { type: 'score', bench: 'lang', gte: 25 },
  },
  {
    id: 'legacy_bank',
    client: 'メガ銀行',
    name: '勘定系システムの移行',
    description: 'COBOLを読めるAIは貴重。前任ベンダーは音信不通。',
    icon: '🏦',
    bench: 'code',
    duration: 300,
    reward: 5e5,
    dataCost: 1e5,
    computeCost: 1e5,
    requires: { type: 'score', bench: 'code', gte: 45 },
  },
  {
    id: 'exam',
    client: '大手予備校',
    name: '難関大入試の模範解答',
    description: '解答速報が問題配布より早いと苦情が来た。',
    icon: '🎓',
    bench: 'math',
    duration: 420,
    reward: 2e7,
    dataCost: 3e6,
    computeCost: 3e6,
    requires: { type: 'score', bench: 'math', gte: 60 },
  },
  {
    id: 'national',
    client: '内閣府っぽい所',
    name: '国家AI戦略の策定支援',
    description: '資料は200ページ。最後のページに「GPUが足りない」。',
    icon: '🛰️',
    bench: 'reason',
    duration: 600,
    reward: 1e9,
    dataCost: 1e8,
    computeCost: 1e8,
    requires: { type: 'score', bench: 'reason', gte: 75 },
  },
];

export const contractById = Object.fromEntries(contracts.map((c) => [c.id, c])) as Record<
  string,
  ContractDef
>;
