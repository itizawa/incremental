import type { Condition } from '../game/types';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: Condition;
}

const a = (
  id: string,
  icon: string,
  name: string,
  description: string,
  condition: Condition,
): AchievementDef => ({ id, icon, name, description, condition });

export const achievements: AchievementDef[] = [
  a('click_1', '👆', 'はじめの一歩', 'データを手動で1回集める', { type: 'clicks', gte: 1 }),
  a('click_100', '🖱️', '腱鞘炎予備軍', '手動収集を100回', { type: 'clicks', gte: 100 }),
  a('click_1000', '🦾', 'マウスが壊れた', '手動収集を1000回', { type: 'clicks', gte: 1000 }),
  a('click_10000', '🏆', '人間クローラー', '手動収集を10000回', { type: 'clicks', gte: 10000 }),
  a('run_1', '🚀', 'Hello, Model', '初めての学習ラン', { type: 'runs', gte: 1 }),
  a('run_50', '🔁', '回せば分かる', '学習ランを50回', { type: 'runs', gte: 50 }),
  a('run_500', '🌀', '学習中毒', '学習ランを500回', { type: 'runs', gte: 500 }),
  a('run_5000', '♻️', '永久機関', '学習ランを5000回', { type: 'runs', gte: 5000 }),
  a('fail_1', '💥', 'NaN を見た', '学習ランが初めて失敗する', { type: 'failedRuns', gte: 1 }),
  a('fail_25', '📉', 'ロスが天井を突き抜けた', '学習ランが25回失敗する', {
    type: 'failedRuns',
    gte: 25,
  }),
  a('contract_1', '🤝', '初めての受託', '受託案件を1件納品する', { type: 'contracts', gte: 1 }),
  a('contract_30', '📦', '下請けの星', '受託案件を30件納品する', { type: 'contracts', gte: 30 }),
  a('contract_300', '👹', '受託の鬼', '受託案件を300件納品する', { type: 'contracts', gte: 300 }),
  a('gen_1', '🛠️', '自動化の夜明け', '最初の設備を買う', { type: 'totalGenerators', gte: 1 }),
  a('gen_50', '🏗️', '設備投資家', '設備を合計50台', { type: 'totalGenerators', gte: 50 }),
  a('gen_250', '🌆', 'サーバー都市', '設備を合計250台', { type: 'totalGenerators', gte: 250 }),
  a('pc_25', '🎮', 'ゲーミングPC博物館', '中古ゲーミングPCを25台', {
    type: 'generator',
    id: 'gaming_pc',
    gte: 25,
  }),
  a('crawler_50', '🕷️', 'クモの巣だらけ', 'クロールくんを50台', {
    type: 'generator',
    id: 'crawler',
    gte: 50,
  }),
  a('self_1', '♾️', 'AIがAIを作る', '自己改善ループを導入', {
    type: 'generator',
    id: 'self_improve',
    gte: 1,
  }),
  a('data_1e4', '💾', 'USBメモリいっぱい', 'データを累計1万集める', {
    type: 'totalEarned',
    resource: 'data',
    gte: 1e4,
  }),
  a('data_1e8', '🗃️', 'インターネットを読み終えた', 'データを累計1億集める', {
    type: 'totalEarned',
    resource: 'data',
    gte: 1e8,
  }),
  a('data_1e12', '🌌', 'データの海で溺れる', 'データを累計1兆集める', {
    type: 'totalEarned',
    resource: 'data',
    gte: 1e12,
  }),
  a('funds_1e4', '💰', '黒字化(一瞬)', '資金を累計1万稼ぐ', {
    type: 'totalEarned',
    resource: 'funds',
    gte: 1e4,
  }),
  a('funds_1e8', '🏦', 'ユニコーン', '資金を累計1億稼ぐ', {
    type: 'totalEarned',
    resource: 'funds',
    gte: 1e8,
  }),
  a('funds_1e12', '👑', 'デカコーン', '資金を累計1兆稼ぐ', {
    type: 'totalEarned',
    resource: 'funds',
    gte: 1e12,
  }),
  a('researcher_1', '🧑‍🔬', 'はじめての同僚', '研究者を1人雇う', { type: 'researchers', gte: 1 }),
  a('researcher_10', '🔬', '研究所っぽくなってきた', '研究者を10人雇う', {
    type: 'researchers',
    gte: 10,
  }),
  a('math_50', '🧮', '九九マスター', '算数ドリルベンチで人間平均を超える', {
    type: 'score',
    bench: 'math',
    gte: 50,
  }),
  a('code_45', '🐛', 'バグを1匹退治', 'バグ退治ベンチで人間平均を超える', {
    type: 'score',
    bench: 'code',
    gte: 45,
  }),
  a('common_60', '📚', '物知り博士', '一般常識クイズで人間平均を超える', {
    type: 'score',
    bench: 'common',
    gte: 60,
  }),
  a('lang_40', '🌐', 'こんにちは世界', '多言語マラソンで人間平均を超える', {
    type: 'score',
    bench: 'lang',
    gte: 40,
  }),
  a('reason_50', '🥊', '口が達者', '屁理屈アリーナで人間平均を超える', {
    type: 'score',
    bench: 'reason',
    gte: 50,
  }),
  a('safety_55', '🦺', '安全運転', '安全運転テストで人間平均を超える', {
    type: 'score',
    bench: 'safety',
    gte: 55,
  }),
  a('avg_75', '📈', 'リーダーボード常連', '平均スコア75%', { type: 'avgScore', gte: 75 }),
  a('min_50', '⚖️', '苦手科目なし', 'すべてのベンチマークで50%以上', {
    type: 'minScore',
    gte: 50,
  }),
  a('model_large', '🦣', '大きいことはいいことだ', '大型モデルを解放', {
    type: 'unlock',
    id: 'model_large',
  }),
  a('model_giga', '🪐', 'もう誰にも止められない', '超巨大モデルを解放', {
    type: 'unlock',
    id: 'model_giga',
  }),
  a('flame_1', '🔥', '燃えてる燃えてる', '初めての炎上', { type: 'flames', gte: 1 }),
  a('flame_10', '🚒', '消防署と顔なじみ', '炎上を10回', { type: 'flames', gte: 10 }),
  a('event_10', '📰', 'お騒がせラボ', 'ランダムイベントを10回経験', { type: 'events', gte: 10 }),
  a('event_50', '🎭', 'ドラマの主人公', 'ランダムイベントを50回経験', { type: 'events', gte: 50 }),
  a('prestige_1', '🌅', '新世代', '初めて世代交代する', { type: 'generation', gte: 2 }),
  a('prestige_5', '🧬', '世代を超えて', '第5世代に到達', { type: 'generation', gte: 5 }),
  a('agi', '🤖', 'AGI到達', 'すべてのベンチマークで人間トップを超える', { type: 'agi' }),
  a('tree_5', '🌳', '知恵の木', 'ひらめきツリーを5つ取得', { type: 'treeCount', gte: 5 }),
  a('play_1h', '⏰', 'ちょっとだけのつもりが', 'プレイ時間1時間', { type: 'playTime', gte: 3600 }),
  a('play_24h', '🌙', '寝てる間も学習中', 'プレイ時間24時間', {
    type: 'playTime',
    gte: 86400,
  }),
];

export const achievementById = Object.fromEntries(achievements.map((x) => [x.id, x])) as Record<
  string,
  AchievementDef
>;
