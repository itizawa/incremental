import type { Condition } from '../game/types';

/** チュートリアルの進行に合わせて段階的に表示する UI 要素 */
export type UiFeature =
  | 'funds'
  | 'generators'
  | 'compute'
  | 'training'
  | 'benchmarks'
  | 'recipe'
  | 'upgrades'
  | 'menus'
  | 'buyAmount'
  | 'events'
  | 'contracts';

export interface TutorialStepDef {
  id: string;
  /** 進行中に表示するヒント */
  hint: string;
  /** 完了条件 */
  done: Condition;
  /** 完了時に表示されるようになる UI 要素 */
  reveals: UiFeature[];
  /** 完了時の通知 */
  doneText: string;
}

/** 上から順に1つずつ進む。完了状態は世代交代しても残る */
export const tutorialSteps: TutorialStepDef[] = [
  {
    id: 'collect',
    hint: '「💾 データを手で集める」を5回押して、学習用のデータを集めましょう(C キーでも押せます)。',
    done: { type: 'clicks', gte: 5 },
    reveals: ['funds', 'generators'],
    doneText: '🔓 「資金」と「設備」が使えるようになった。',
  },
  {
    id: 'buy_pc',
    hint: '「設備」から 🖥️ 中古ゲーミングPC を買いましょう。計算力⚡が自動で増えていきます。',
    done: { type: 'generator', id: 'gaming_pc', gte: 1 },
    reveals: ['compute', 'training'],
    doneText: '🔓 「計算力」と「学習ラン」が使えるようになった。',
  },
  {
    id: 'first_run',
    hint: 'データ💾10 と計算力⚡5 が貯まったら「学習ラン開始」でモデルを学習させましょう。',
    done: { type: 'runs', gte: 1 },
    reveals: ['benchmarks', 'recipe', 'upgrades', 'menus', 'contracts'],
    doneText:
      '🔓 「ベンチマーク」「データレシピ」「アップグレード」「受託開発」が使えるようになった。',
  },
  {
    id: 'grow',
    hint: 'スコアが上がるほどAPI収益💰が増えます。資金が足りなければ「受託開発」で稼ぐのも手です。設備やアップグレードを買いながら、学習ランを合計3回行いましょう。',
    done: { type: 'runs', gte: 3 },
    reveals: ['buyAmount', 'events'],
    doneText: '📖 チュートリアル完了!研究者の採用やランダムイベントも始まります。',
  },
];

export const tutorialStepById = Object.fromEntries(tutorialSteps.map((s) => [s.id, s])) as Record<
  string,
  TutorialStepDef
>;
