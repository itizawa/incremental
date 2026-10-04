import type { BenchmarkId, Condition, Effect, ResourceId } from '../game/types';

export type EventEffect =
  /** 現在の所持量に対する割合で増減(負なら減少) */
  | { type: 'resourceFraction'; resource: ResourceId; fraction: number }
  /** 現在の毎秒生産量 × 秒数ぶん獲得 */
  | { type: 'resourceSeconds'; resource: ResourceId; seconds: number }
  /** 一時的な効果 */
  | { type: 'buff'; label: string; duration: number; effects: Effect[] }
  /** ベンチマークの進捗を割合で増減 */
  | { type: 'progress'; bench: BenchmarkId | 'all'; fraction: number }
  /** 炎上としてカウントする */
  | { type: 'flame' };

export interface EventOutcome {
  weight: number;
  /** 幸運補正の対象になる良い結果 */
  good?: boolean;
  text: string;
  effects: EventEffect[];
}

export interface EventChoice {
  label: string;
  outcomes: EventOutcome[];
}

export interface EventDef {
  id: string;
  icon: string;
  title: string;
  text: string;
  weight: number;
  /** 再発までの秒数 */
  cooldown: number;
  /** 炎上系。安全性スコアが低いと重みが増える */
  flame?: boolean;
  condition?: Condition;
  choices: EventChoice[];
}

const ok = (text: string, effects: EventEffect[], weight = 1): EventOutcome => ({
  weight,
  good: true,
  text,
  effects,
});
const ng = (text: string, effects: EventEffect[], weight = 1): EventOutcome => ({
  weight,
  text,
  effects,
});
const buff = (label: string, duration: number, effects: Effect[]): EventEffect => ({
  type: 'buff',
  label,
  duration,
  effects,
});

export const events: EventDef[] = [
  {
    id: 'gpu_shortage',
    icon: '🚫',
    title: 'GPU不足',
    text: '世界的にGPUが品切れ。転売価格は定価の3倍だ。',
    weight: 10,
    cooldown: 600,
    condition: { type: 'generator', id: 'gaming_pc', gte: 3 },
    choices: [
      {
        label: '転売品を買う(資金30%)',
        outcomes: [
          ok('なんとか確保。計算力が10分間2倍!', [
            { type: 'resourceFraction', resource: 'funds', fraction: -0.3 },
            buff('転売GPU', 600, [{ type: 'resourceMult', resource: 'compute', mult: 2 }]),
          ]),
        ],
      },
      {
        label: 'じっと待つ',
        outcomes: [
          ng('計算力が5分間半減。みんなでカードゲームをして過ごした。', [
            buff('GPU不足', 300, [{ type: 'resourceMult', resource: 'compute', mult: 0.5 }]),
          ]),
          ok('意外とすぐ入荷した!', [], 0.3),
        ],
      },
    ],
  },
  {
    id: 'mystery_investor',
    icon: '🕴️',
    title: '謎の投資家が現れた',
    text: 'サングラスの人物が「君のモデルに賭けたい」と言っている。',
    weight: 8,
    cooldown: 900,
    condition: { type: 'runs', gte: 3 },
    choices: [
      {
        label: '握手する',
        outcomes: [
          ok('本物だった!資金が5分ぶん増えた。', [
            { type: 'resourceSeconds', resource: 'funds', seconds: 300 },
          ]),
          ng('ただのコスプレイヤーだった。名刺だけもらった。', [], 0.6),
        ],
      },
      {
        label: '怪しいので断る',
        outcomes: [
          ok('慎重さが評価され、少し資金が増えた。', [
            { type: 'resourceSeconds', resource: 'funds', seconds: 30 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'power_outage',
    icon: '🔌',
    title: '学習中にサーバー室で停電',
    text: '誰かが電子レンジとドライヤーを同時に使ったらしい。',
    weight: 7,
    cooldown: 900,
    condition: { type: 'runs', gte: 5 },
    choices: [
      {
        label: '自家発電に切り替える(資金10%)',
        outcomes: [
          ok('無事に復旧。何事もなかった。', [
            { type: 'resourceFraction', resource: 'funds', fraction: -0.1 },
          ]),
        ],
      },
      {
        label: '復旧を待つ',
        outcomes: [
          ng('学習速度が3分間半減した。', [
            buff('停電の後遺症', 180, [{ type: 'runSpeedMult', mult: 0.5 }]),
          ]),
          ok('すぐ復旧した。電子レンジは撤去された。', [], 0.5),
        ],
      },
    ],
  },
  {
    id: 'paper_flame',
    icon: '🔥',
    title: '論文が炎上',
    text: '発表した論文のグラフの縦軸が0から始まっていないと指摘された。',
    weight: 5,
    cooldown: 600,
    flame: true,
    condition: { type: 'runs', gte: 8 },
    choices: [
      {
        label: '誠実に謝罪する',
        outcomes: [
          ok('誠実な対応が評価された。安全性スコアが少し上がった。', [
            { type: 'progress', bench: 'safety', fraction: 0.05 },
          ]),
          ng(
            '謝罪文の誤字でさらに炎上。資金が10%減った。',
            [{ type: 'flame' }, { type: 'resourceFraction', resource: 'funds', fraction: -0.1 }],
            0.4,
          ),
        ],
      },
      {
        label: '「これは新しい可視化手法です」と主張',
        outcomes: [
          ng('大炎上。収益が10分間半減。', [
            { type: 'flame' },
            buff('炎上中', 600, [{ type: 'revenueMult', mult: 0.5 }]),
          ]),
          ok(
            'なぜか新手法として流行った。データ5分ぶん獲得!',
            [{ type: 'resourceSeconds', resource: 'data', seconds: 300 }],
            0.3,
          ),
        ],
      },
    ],
  },
  {
    id: 'chatbot_rant',
    icon: '🤬',
    title: 'モデルが暴言を吐いた',
    text: '「月曜日は滅びるべき」とユーザーに力説したらしい。',
    weight: 6,
    cooldown: 600,
    flame: true,
    condition: { type: 'runs', gte: 10 },
    choices: [
      {
        label: '安全性チームに投げる',
        outcomes: [
          ok('修正完了。安全運転テストの伸びが5分間2倍。', [
            buff('安全性強化週間', 300, [{ type: 'benchMult', bench: 'safety', mult: 2 }]),
          ]),
        ],
      },
      {
        label: 'ネタとして公式が乗っかる',
        outcomes: [
          ok(
            'バズった!資金が3分ぶん増えた。',
            [{ type: 'resourceSeconds', resource: 'funds', seconds: 180 }],
            0.5,
          ),
          ng('炎上。収益が5分間半減。', [
            { type: 'flame' },
            buff('炎上中', 300, [{ type: 'revenueMult', mult: 0.5 }]),
          ]),
        ],
      },
    ],
  },
  {
    id: 'data_leak',
    icon: '🕳️',
    title: '学習データに個人情報が混入',
    text: '誰かの買い物リストが学習データに入っていた。「牛乳、卵、勇気」。',
    weight: 4,
    cooldown: 900,
    flame: true,
    condition: { type: 'totalEarned', resource: 'data', gte: 5000 },
    choices: [
      {
        label: 'データを洗い直す(データ20%)',
        outcomes: [
          ok('きれいになった。', [{ type: 'resourceFraction', resource: 'data', fraction: -0.2 }]),
        ],
      },
      {
        label: '見なかったことにする',
        outcomes: [
          ng('バレて炎上。データ生産が10分間半減。', [
            { type: 'flame' },
            buff('監査対応中', 600, [{ type: 'resourceMult', resource: 'data', mult: 0.5 }]),
          ]),
          ok('誰も気づかなかった……今回は。', [], 0.5),
        ],
      },
    ],
  },
  {
    id: 'hackathon',
    icon: '🍕',
    title: '社内ハッカソン',
    text: 'ピザとエナドリが届いた。徹夜の準備はできている。',
    weight: 7,
    cooldown: 900,
    condition: { type: 'unlock', id: 'researchers' },
    choices: [
      {
        label: '全力で参加',
        outcomes: [
          ok('すごいアイデアが出た!学習成果が10分間1.5倍。', [
            buff('ハッカソンの余韻', 600, [{ type: 'runGainMult', mult: 1.5 }]),
          ]),
          ng('全員寝落ちした。', [], 0.4),
        ],
      },
      {
        label: 'ピザだけ食べる',
        outcomes: [ok('おいしかった。', [])],
      },
    ],
  },
  {
    id: 'viral_demo',
    icon: '📹',
    title: 'デモ動画がバズった',
    text: 'モデルが猫の気持ちを翻訳する動画が100万再生。',
    weight: 6,
    cooldown: 900,
    condition: { type: 'avgScore', gte: 10 },
    choices: [
      {
        label: 'API の宣伝をする',
        outcomes: [
          ok('問い合わせ殺到!収益が10分間2倍。', [
            buff('バズ効果', 600, [{ type: 'revenueMult', mult: 2 }]),
          ]),
        ],
      },
      {
        label: '猫のデータを集める',
        outcomes: [
          ok('猫データ大量入手。データ5分ぶん獲得。', [
            { type: 'resourceSeconds', resource: 'data', seconds: 300 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'mysterious_paper',
    icon: '📄',
    title: '謎の論文',
    text: '著者不明の論文「Attention Is All You Need (Probably)」が見つかった。',
    weight: 6,
    cooldown: 1200,
    condition: { type: 'unlock', id: 'model_medium' },
    choices: [
      {
        label: '実装してみる',
        outcomes: [
          ok('本当に効いた!屁理屈アリーナの進捗+10%。', [
            { type: 'progress', bench: 'reason', fraction: 0.1 },
          ]),
          ng(
            'ただのポエムだった。学習速度が3分間0.8倍。',
            [buff('ポエム読解疲れ', 180, [{ type: 'runSpeedMult', mult: 0.8 }])],
            0.7,
          ),
        ],
      },
      {
        label: '読むだけにする',
        outcomes: [
          ok('いい刺激になった。', [{ type: 'progress', bench: 'reason', fraction: 0.02 }]),
        ],
      },
    ],
  },
  {
    id: 'benchmark_leak',
    icon: '🙈',
    title: 'ベンチマークの答えが流出',
    text: 'テスト問題の答えがネットに出回っている。学習データに混ぜれば……',
    weight: 4,
    cooldown: 1500,
    flame: true,
    condition: { type: 'avgScore', gte: 15 },
    choices: [
      {
        label: '使わない(正々堂々)',
        outcomes: [
          ok('誠実さが評価された。安全運転テストの進捗+5%。', [
            { type: 'progress', bench: 'safety', fraction: 0.05 },
          ]),
        ],
      },
      {
        label: 'こっそり使う',
        outcomes: [
          ng('即バレ。全ベンチマークの進捗-10%、大炎上。', [
            { type: 'flame' },
            { type: 'progress', bench: 'all', fraction: -0.1 },
          ]),
          ok(
            'バレなかった。全ベンチマークの進捗+3%。罪悪感も+3%。',
            [{ type: 'progress', bench: 'all', fraction: 0.03 }],
            0.4,
          ),
        ],
      },
    ],
  },
  {
    id: 'intern',
    icon: '🧑‍🎓',
    title: '優秀なインターン',
    text: '大学生インターンが「このコード、遅くないですか?」と言っている。',
    weight: 6,
    cooldown: 900,
    condition: { type: 'runs', gte: 15 },
    choices: [
      {
        label: '任せてみる',
        outcomes: [
          ok('天才だった。学習速度が10分間1.5倍。', [
            buff('インターンの最適化', 600, [{ type: 'runSpeedMult', mult: 1.5 }]),
          ]),
          ng(
            '本番DBを消しかけた。データ-10%。',
            [{ type: 'resourceFraction', resource: 'data', fraction: -0.1 }],
            0.4,
          ),
        ],
      },
      {
        label: 'コーヒーを淹れてもらう',
        outcomes: [ok('おいしいコーヒーだった。', [])],
      },
    ],
  },
  {
    id: 'cloud_sale',
    icon: '☁️',
    title: 'クラウド大セール',
    text: '「今だけ!計算力50%オフ!」という広告が届いた。',
    weight: 6,
    cooldown: 900,
    condition: { type: 'unlock', id: 'tier2' },
    choices: [
      {
        label: '買い込む(資金15%)',
        outcomes: [
          ok('計算力10分ぶん獲得!', [
            { type: 'resourceFraction', resource: 'funds', fraction: -0.15 },
            { type: 'resourceSeconds', resource: 'compute', seconds: 600 },
          ]),
        ],
      },
      {
        label: 'スルー',
        outcomes: [ok('セールは毎週やっている。', [])],
      },
    ],
  },
  {
    id: 'competitor_release',
    icon: '🏁',
    title: 'ライバル社が新モデル発表',
    text: '「ClosedBrain 5」がリーダーボード1位に。社内に緊張が走る。',
    weight: 6,
    cooldown: 1200,
    condition: { type: 'avgScore', gte: 20 },
    choices: [
      {
        label: '徹夜で追いかける',
        outcomes: [
          ok('火事場の馬鹿力。学習速度が5分間2倍。', [
            buff('徹夜モード', 300, [{ type: 'runSpeedMult', mult: 2 }]),
          ]),
          ng(
            '全員体調を崩した。学習速度が5分間0.7倍。',
            [buff('寝不足', 300, [{ type: 'runSpeedMult', mult: 0.7 }])],
            0.4,
          ),
        ],
      },
      {
        label: '自分たちのペースを守る',
        outcomes: [ok('焦らないのも実力のうち。', [])],
      },
    ],
  },
  {
    id: 'cat_on_keyboard',
    icon: '🐈',
    title: '猫がキーボードの上に',
    text: 'オフィス猫が学習設定ファイルの上で寝ている。',
    weight: 5,
    cooldown: 900,
    choices: [
      {
        label: 'そっとどかす',
        outcomes: [
          ok('猫は不満そうだったが学習は無事。データを少し獲得。', [
            { type: 'resourceSeconds', resource: 'data', seconds: 60 },
          ]),
        ],
      },
      {
        label: '猫の入力を採用する',
        outcomes: [
          ok(
            'なぜか精度が上がった。多言語マラソンの進捗+5%(猫語)。',
            [{ type: 'progress', bench: 'lang', fraction: 0.05 }],
            0.5,
          ),
          ng('学習率が 0.0000000001 になっていた。学習速度が3分間半減。', [
            buff('猫の設定', 180, [{ type: 'runSpeedMult', mult: 0.5 }]),
          ]),
        ],
      },
    ],
  },
  {
    id: 'government_hearing',
    icon: '🏛️',
    title: '国会に呼ばれた',
    text: 'AIの安全性について説明を求められた。',
    weight: 4,
    cooldown: 1800,
    condition: { type: 'avgScore', gte: 35 },
    choices: [
      {
        label: '安全性の取り組みを説明する',
        outcomes: [
          ok('高評価。安全運転テストの進捗+10%。', [
            { type: 'progress', bench: 'safety', fraction: 0.1 },
          ]),
          ng('専門用語を使いすぎて誰にも伝わらなかった。', [], 0.4),
        ],
      },
      {
        label: 'デモで押し切る',
        outcomes: [
          ok(
            '議員がファンになった。収益が10分間1.5倍。',
            [buff('政府御用達', 600, [{ type: 'revenueMult', mult: 1.5 }])],
            0.5,
          ),
          ng('デモ中にモデルが議員の名前を間違えて炎上。', [
            { type: 'flame' },
            buff('炎上中', 300, [{ type: 'revenueMult', mult: 0.5 }]),
          ]),
        ],
      },
    ],
  },
  {
    id: 'hallucination',
    icon: '🌈',
    title: 'もっともらしい嘘',
    text: 'モデルが「富士山は東京ドーム3個分」と自信満々に回答した。',
    weight: 6,
    cooldown: 900,
    flame: true,
    condition: { type: 'runs', gte: 12 },
    choices: [
      {
        label: 'ファクトチェックデータを追加(データ15%)',
        outcomes: [
          ok('一般常識クイズの進捗+5%。', [
            { type: 'resourceFraction', resource: 'data', fraction: -0.15 },
            { type: 'progress', bench: 'common', fraction: 0.05 },
          ]),
        ],
      },
      {
        label: '「創造性の表れです」と発表',
        outcomes: [
          ng('ネットで大喜利が始まり炎上。', [
            { type: 'flame' },
            buff('大喜利の的', 300, [{ type: 'revenueMult', mult: 0.6 }]),
          ]),
          ok(
            'アート界隈から好評。資金を少し獲得。',
            [{ type: 'resourceSeconds', resource: 'funds', seconds: 120 }],
            0.4,
          ),
        ],
      },
    ],
  },
  {
    id: 'open_dataset',
    icon: '🎁',
    title: '巨大オープンデータセット公開',
    text: '親切な研究室が整理済みデータセットを無料公開した。',
    weight: 6,
    cooldown: 1200,
    condition: { type: 'totalEarned', resource: 'data', gte: 1000 },
    choices: [
      {
        label: 'ありがたく使う',
        outcomes: [
          ok('データ5分ぶん獲得!', [{ type: 'resourceSeconds', resource: 'data', seconds: 300 }]),
        ],
      },
      {
        label: 'お礼に寄付する(資金5%)',
        outcomes: [
          ok('データ10分ぶん獲得!研究室からお礼状が届いた。', [
            { type: 'resourceFraction', resource: 'funds', fraction: -0.05 },
            { type: 'resourceSeconds', resource: 'data', seconds: 600 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'cooling_failure',
    icon: '🥵',
    title: '冷却装置が故障',
    text: 'GPUの温度が目玉焼きを焼けるレベルに。',
    weight: 5,
    cooldown: 1200,
    condition: { type: 'generator', id: 'gpu_rack', gte: 5 },
    choices: [
      {
        label: '修理業者を呼ぶ(資金10%)',
        outcomes: [
          ok('すぐ直った。', [{ type: 'resourceFraction', resource: 'funds', fraction: -0.1 }]),
        ],
      },
      {
        label: '扇風機で耐える',
        outcomes: [
          ng('計算力が10分間0.6倍。', [
            buff('熱暴走', 600, [{ type: 'resourceMult', resource: 'compute', mult: 0.6 }]),
          ]),
          ok('扇風機が意外と優秀だった。', [], 0.4),
        ],
      },
    ],
  },
  {
    id: 'influencer',
    icon: '🤳',
    title: 'インフルエンサーが紹介',
    text: '「このAI、私より賢いかも」と有名配信者が発言。',
    weight: 5,
    cooldown: 1200,
    condition: { type: 'avgScore', gte: 25 },
    choices: [
      {
        label: 'コラボを申し込む',
        outcomes: [
          ok('大成功。収益5分ぶん獲得。', [
            { type: 'resourceSeconds', resource: 'funds', seconds: 300 },
          ]),
          ng('配信中にモデルが配信者をからかって炎上。', [{ type: 'flame' }], 0.3),
        ],
      },
      {
        label: '静観する',
        outcomes: [
          ok('話題が自然に広がった。', [
            { type: 'resourceSeconds', resource: 'funds', seconds: 60 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'ai_writes_code',
    icon: '🤖',
    title: 'モデルが自分の改善案を提案',
    text: '「私の学習スクリプト、ここ直したほうがいいですよ」',
    weight: 5,
    cooldown: 1500,
    condition: { type: 'unlock', id: 'self_improve' },
    choices: [
      {
        label: 'マージする',
        outcomes: [
          ok('本当に良くなった。学習成果が10分間2倍。', [
            buff('AIによる自己改善', 600, [{ type: 'runGainMult', mult: 2 }]),
          ]),
          ng('テストを全部消してただけだった。', [], 0.3),
        ],
      },
      {
        label: 'レビューを丁寧にする',
        outcomes: [
          ok('安全運転テストの進捗+5%。', [{ type: 'progress', bench: 'safety', fraction: 0.05 }]),
        ],
      },
    ],
  },
];

export const eventById = Object.fromEntries(events.map((e) => [e.id, e])) as Record<
  string,
  EventDef
>;
