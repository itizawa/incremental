/** バランス係数はすべてここに集約する */
export const balance = {
  /** ゲームループの固定タイムステップ(秒) */
  tickSeconds: 0.1,
  /** これより長い経過はオフライン扱いで粗く近似する(秒) */
  catchUpThresholdSeconds: 5,

  start: {
    funds: 10,
    data: 0,
    compute: 0,
  },

  click: {
    /** 手動収集1回あたりのデータ */
    baseData: 1,
    /** データ生産毎秒に対する手動収集の上乗せ割合 */
    fractionOfDps: 0.05,
  },

  generators: {
    defaultCostGrowth: 1.15,
  },

  training: {
    baseFailChance: 0.08,
    /** checkpoint フラグがあると失敗時にこの割合の成果を残す */
    checkpointKeep: 0.5,
    /** 失敗時のコスト返却割合 */
    failRefund: 0,
  },

  benchmarks: {
    /** score = 100 * p^k / (p^k + D^k) */
    curveExponent: 0.3,
    /** レシピで重点にしたベンチマークへの倍率 */
    focusWeight: 3,
    /** 重点以外のベンチマークへの倍率 */
    offFocusWeight: 0.4,
  },

  revenue: {
    /** 資金系設備の生産 = base * (1 + avgScore * perScore) */
    perScore: 0.08,
    /** 学習済みモデルの API 収益(資金/秒) = capabilityRevenue * 平均スコア */
    capabilityRevenue: 0.05,
  },

  contracts: {
    /** 報酬の品質倍率 = 1 + 担当ベンチマークのスコア * qualityPerScore */
    qualityPerScore: 0.03,
    /** 報酬に上乗せする「納期中の資金収入」の割合(終盤も案件が見劣りしないように) */
    incomeShare: 0.25,
    /** 「手伝う」1回で進む秒数 */
    workSeconds: 1,
    /** 1 tick で完了できる案件の上限(オフライン計算用) */
    maxPerTick: 100,
  },

  researchers: {
    baseCap: 5,
    baseCost: 200,
    costGrowth: 1.6,
    /** 割り当て効果 = 1 + power * n^exponent */
    power: 0.35,
    exponent: 0.6,
  },

  alignment: {
    /** 安全性への投資1回あたりの資金割合 */
    investFraction: 0.25,
    /** 安全性倍率 = 1 + perLog * log10(1 + spent) */
    perLog: 0.25,
  },

  flame: {
    /** 安全性スコアがこれ未満だと炎上確率が上がる */
    safeScore: 50,
    /** 安全性スコア0での炎上倍率 */
    maxMult: 4,
  },

  events: {
    /** ランダムイベントの平均発生間隔(秒) */
    meanInterval: 150,
    minInterval: 60,
  },

  news: {
    interval: 12,
  },

  offline: {
    baseCapHours: 12,
    maxCapHours: 72,
    baseEfficiency: 1,
    /** オフライン計算で使う最大ステップ数 */
    maxSteps: 2000,
  },

  prestige: {
    /** 世代交代の解放に必要な「屁理屈アリーナ」スコア */
    requiredScore: 40,
    requiredBench: 'reason' as const,
    /** ひらめき = floor(base * (scoreSum/100)^exponent * genDecay) */
    insightBase: 1,
    insightExponent: 2,
    /** 世代が進むごとの獲得量逓減: 1 / (1 + decay * (gen-1)) */
    insightGenDecay: 0.15,
    /** 世代ごとの難易度上昇(ベンチマーク難易度の倍率) */
    difficultyGrowth: 1.45,
    /** 世代ごとの学習コスト上昇 */
    runCostGrowth: 1.15,
  },

  insight: {
    /** 累計ひらめき1つごとの学習成果ボーナス */
    runGainPerInsight: 0.05,
  },

  achievements: {
    /** 実績1つごとの全生産ボーナス */
    bonusPerAchievement: 0.01,
  },

  log: {
    maxEntries: 60,
  },

  ranking: {
    /** 計測方法(未確定)。'realTime' = 初回起動からの実時間, 'activeTime' = プレイ中の時間 */
    metric: 'realTime' as 'realTime' | 'activeTime',
  },
} as const;
