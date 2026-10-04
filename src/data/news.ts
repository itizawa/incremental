import type { Condition } from '../game/types';

export interface NewsDef {
  text: string;
  condition?: Condition;
}

const n = (text: string, condition?: Condition): NewsDef => ({ text, condition });

export const news: NewsDef[] = [
  // 常時
  n('【速報】GPU、今日も足りない。'),
  n('業界関係者「来年にはGPUが余る」と10年連続で予想。'),
  n('新卒の志望動機ランキング1位は「GPUを触りたいから」。'),
  n('ある研究者「ハイパーパラメータは勘です」と正直に告白。'),
  n('論文の締め切り前夜、全世界のGPU使用率が100%に。'),
  n('「AIに仕事を奪われる」と嘆くAIが話題に。'),
  n('調査: 開発者の87%が「とりあえず学習率を下げる」と回答。'),
  n('コーヒーの消費量とモデルの精度に相関。因果関係は不明。'),
  n('今日の名言:「ロスが下がらないなら、データを増やせばいいじゃない」'),
  n('天気予報: 明日はところによりGPU不足、のち晴れ。'),
  n('「プロンプトエンジニア」の求人、「プロンプトを書くAI」に置き換えられる。'),
  n('ベンチマーク作成者、「もう少し難しくすればよかった」と毎回後悔。'),
  n('電力会社「最近のお客様はみんなデータセンターです」'),
  n('ペット用AIアシスタント、犬語対応が遅れていると苦情。'),
  n('研究者の間で「ソースはarXiv」が口癖に。'),
  n('今年の流行語大賞ノミネート:「それ、ハルシネーションです」'),
  n('「スケールは全てを解決する」と書かれたTシャツが完売。'),
  n('リーダーボードの1位、毎週入れ替わる。'),
  n('とある開発者、エラーメッセージを読まずに3日を溶かす。'),
  n('ClosedBrain社、またしても「次のモデルは危険すぎて公開できない」と発表。'),
  n('ミニマリスト研究者、パラメータ数を3まで削減。精度は察してほしい。'),
  n('会議の8割が「GPUいつ届く?」で終わる。'),
  n('AI同士で会話させたら3往復目で天気の話しかしなくなった。'),
  n('「データは新しい石油」に続き「GPUは新しい金」と経済誌。'),
  n('サーバー室のエアコン、社内で最も大切にされている存在に。'),
  // 序盤
  n('近所の人「あの会社、毎晩PCのファンの音がうるさい」', {
    type: 'not',
    of: { type: 'unlock', id: 'tier2' },
  }),
  n('創業メンバー、手でデータを集めながら「これがスタートアップか」と遠い目。', {
    type: 'not',
    of: { type: 'unlock', id: 'tier2' },
  }),
  n('地元のパソコン教室から「うちの生徒より賢い」と問い合わせ。', {
    type: 'avgScore',
    gte: 5,
  }),
  n('クロールくん、迷子になって猫画像サイトから帰ってこない。', {
    type: 'generator',
    id: 'crawler',
    gte: 3,
  }),
  n('中古ゲーミングPCの虹色LED、社内の照明代わりに。', {
    type: 'generator',
    id: 'gaming_pc',
    gte: 5,
  }),
  n('お試しAPIのユーザー、主な用途は「夕飯の献立」。', {
    type: 'generator',
    id: 'api_endpoint',
    gte: 1,
  }),
  // 中盤
  n('アノテーター部隊、エナジードリンクの空き缶でピラミッドを建設。', {
    type: 'generator',
    id: 'annotators',
    gte: 3,
  }),
  n('GPUラック到着の日、社員全員が箱の前で記念撮影。', {
    type: 'generator',
    id: 'gpu_rack',
    gte: 1,
  }),
  n('研究者「割り当ての理由? 好きなベンチマークだからです」', {
    type: 'researchers',
    gte: 1,
  }),
  n('法人営業部、「AIで何でもできます」と言いすぎて自社のモデルに諭される。', {
    type: 'generator',
    id: 'enterprise',
    gte: 3,
  }),
  n('中型モデル、ついに「すみません、よくわかりません」を覚える。', {
    type: 'unlock',
    id: 'model_medium',
  }),
  n('算数ドリルベンチの成績が上がり、社内の経費精算をモデルに任せる案が浮上。', {
    type: 'score',
    bench: 'math',
    gte: 30,
  }),
  n('バグ退治ベンチの成績向上。ただし新しいバグも生み出せるように。', {
    type: 'score',
    bench: 'code',
    gte: 30,
  }),
  n('多言語マラソン、関西弁モードが予想外の人気。', { type: 'score', bench: 'lang', gte: 25 }),
  n('屁理屈アリーナで勝ちすぎたモデル、社内会議への参加を禁止される。', {
    type: 'score',
    bench: 'reason',
    gte: 35,
  }),
  n('安全性が低すぎて、モデルが「火の扱い方」を嬉々として説明し始めた。', {
    type: 'all',
    of: [
      { type: 'runs', gte: 10 },
      { type: 'not', of: { type: 'score', bench: 'safety', gte: 20 } },
    ],
  }),
  n('安全運転テスト高得点。モデルが横断歩道の前で必ず左右を確認するように。', {
    type: 'score',
    bench: 'safety',
    gte: 50,
  }),
  n('データセンター建設予定地、地元のゆるキャラが反対運動。', {
    type: 'unlock',
    id: 'tier3',
  }),
  n('掲示板まとめスクレイパー、学習データに「草」が多すぎると指摘される。', {
    type: 'generator',
    id: 'scraper_farm',
    gte: 1,
  }),
  n('AIアプリ乱立ストア、同じアプリが300種類並ぶ。', {
    type: 'generator',
    id: 'app_store',
    gte: 1,
  }),
  n('大型モデル、自己紹介が長すぎて面接に落ちる。', { type: 'unlock', id: 'model_large' }),
  // 終盤
  n('合成データ工場、生成したデータで学習したモデルが生成したデータで……(以下略)', {
    type: 'generator',
    id: 'synth_data',
    gte: 1,
  }),
  n('湖畔の液冷メガDC、地元の温泉として観光名所に。', {
    type: 'generator',
    id: 'mega_dc',
    gte: 1,
  }),
  n('自己改善ループ、自分のコミットメッセージを「改善」だけにする癖が判明。', {
    type: 'generator',
    id: 'self_improve',
    gte: 1,
  }),
  n('巨大モデル、ついに冗談の「間」を理解する。', { type: 'unlock', id: 'model_huge' }),
  n('超巨大モデル、「AGIまであと少しです」と自己申告。', { type: 'unlock', id: 'model_giga' }),
  n('平均スコアが人間平均を突破。人類代表が「まだ慌てる時間じゃない」と会見。', {
    type: 'avgScore',
    gte: 55,
  }),
  n('評論家「全ベンチマーク人間超えは時間の問題」', { type: 'minScore', gte: 70 }),
  // 炎上・世代・AGI
  n('炎上対応マニュアル、第3版に改訂。', { type: 'flames', gte: 3 }),
  n('広報担当、謝罪文のテンプレートを辞書登録。', { type: 'flames', gte: 6 }),
  n('新世代のモデル、先代の黒歴史を学習データから知ってしまう。', {
    type: 'generation',
    gte: 2,
  }),
  n('第3世代、「おじいちゃんモデルの話」を聞くのが好き。', { type: 'generation', gte: 3 }),
  n('ひらめきの貯金、社内の金庫で厳重保管。', { type: 'generation', gte: 2 }),
  n('【号外】AGI到達。モデルの最初の一言は「GPUが足りない」だった。', { type: 'agi' }),
  n('AGI、休暇を申請。理由は「推論しすぎて疲れた」。', { type: 'agi' }),
  n('AGI到達後も、なぜかGPUは足りない。', { type: 'agi' }),
];
