/**
 * ヘッドレスのバランス検証(npm run sim)
 * 「最適に近い購入戦略」と「ほぼ放置」の2種類のボットで進行をシミュレートし、
 * マイルストーンの到達時間を出力する。
 */
import { balance } from '../src/data/balance';
import { benchmarks, coreBenchmarks } from '../src/data/benchmarks';
import { generators } from '../src/data/generators';
import { insightTree } from '../src/data/insightTree';
import { modelSizes, recipes } from '../src/data/training';
import { unlocks } from '../src/data/unlocks';
import {
  assignResearcher,
  assignedTotal,
  buyUpgrade,
  collectData,
  hireResearcher,
  investAlignment,
  researcherCap,
  researcherCost,
  resolveEvent,
  visibleUpgrades,
} from '../src/game/actions';
import {
  buyGenerator,
  generatorCost,
  generatorProduction,
  isGeneratorUnlocked,
} from '../src/game/economy';
import {
  availableContracts,
  canAffordContract,
  contractReward,
  startContract,
} from '../src/game/contracts';
import { productionRates } from '../src/game/economy';
import { computeModifiers } from '../src/game/modifiers';
import {
  buyTreeNode,
  canBuyTreeNode,
  canPrestige,
  insightGain,
  prestige,
} from '../src/game/prestige';
import { allScores, averageCoreScore } from '../src/game/scores';
import { createInitialState } from '../src/game/state';
import { tick } from '../src/game/tick';
import { canAffordRun, isModelUnlocked, startRun } from '../src/game/training';
import type { GameState } from '../src/game/types';

interface BotConfig {
  name: string;
  /** プレイヤーが操作するタイミング(秒)を返す */
  isActive: (t: number) => boolean;
  clicksPerSecond: (t: number) => number;
  maxHours: number;
}

const fmt = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${h}h${String(m).padStart(2, '0')}m${String(s).padStart(2, '0')}s`;
};

function playerTurn(state: GameState): GameState {
  let s = state;
  if (s.pendingEvent) s = resolveEvent(s, 0);
  // ひらめきツリー(安い順)
  for (const node of [...insightTree].sort((a, b) => a.cost - b.cost)) {
    if (canBuyTreeNode(s, node.id)) s = buyTreeNode(s, node.id);
  }
  // アップグレード(安い順、排他は最初の選択肢)
  for (let i = 0; i < 10; i++) {
    const ups = visibleUpgrades(s)
      .filter((u) => s.resources[u.costResource].gte(u.cost))
      .sort((a, b) => a.cost - b.cost);
    if (ups.length === 0) break;
    s = buyUpgrade(s, ups[0].id);
  }
  // 研究者
  for (let i = 0; i < 5; i++) {
    const mods = computeModifiers(s);
    if (!s.unlocks.includes('researchers') || s.researchers.hired >= researcherCap(mods)) break;
    // 資金の半分以下なら雇う
    if (researcherCost(s, mods).gt(s.resources.funds.mul(0.5))) break;
    s = hireResearcher(s);
  }
  // 割り当て: 一番弱いコアベンチへ
  while (assignedTotal(s) < s.researchers.hired) {
    const scores = allScores(s);
    const weakest = [...coreBenchmarks].sort((a, b) => scores[a.id] - scores[b.id])[0];
    s = assignResearcher(s, weakest.id, 1);
  }
  // 安全性が一番低いならアライメント投資(資金に余裕があるとき)
  {
    const scores = allScores(s);
    const weakest = [...coreBenchmarks].sort((a, b) => scores[a.id] - scores[b.id])[0];
    if (
      weakest.id === 'safety' &&
      s.unlocks.includes('alignment') &&
      s.alignmentSpent.lt(s.stats.fundsEarned.mul(0.1))
    ) {
      s = investAlignment(s);
    }
  }
  // 設備: 費用対効果が最も良いものを買えるだけ
  for (let i = 0; i < 200; i++) {
    const mods = computeModifiers(s);
    const scores = allScores(s);
    const options = generators
      .filter((g) => isGeneratorUnlocked(s, g))
      .map((g) => {
        const owned = s.generators[g.id] ?? 0;
        const cost = generatorCost(g, owned, mods);
        const prod = g.produces ? generatorProduction(g, 1, mods, scores) : 1e9;
        // 資源ごとに少しずつ重みを変える
        const w = g.produces === 'funds' ? 1.5 : g.produces === 'compute' ? 1.2 : 1;
        return { g, cost, value: (prod * w) / cost.toNumber() };
      })
      .filter((o) => o.cost.lte(s.resources.funds));
    if (options.length === 0) break;
    options.sort((a, b) => b.value - a.value);
    s = buyGenerator(s, options[0].g.id, mods, 1);
  }
  // 受託開発: 資源の3割以内で受けられる中で一番儲かる案件
  if (!s.contract && (s.run || s.persistent.lifetime.runs > 0)) {
    const mods = computeModifiers(s);
    const scores = allScores(s);
    const rates = productionRates(s, mods, scores);
    const best = availableContracts(s, scores)
      .filter(
        (c) =>
          canAffordContract(s, c) &&
          s.resources.data.mul(0.3).gte(c.dataCost) &&
          s.resources.compute.mul(0.3).gte(c.computeCost),
      )
      .sort(
        (a, b) => contractReward(b, mods, scores, rates) - contractReward(a, mods, scores, rates),
      )[0];
    if (best) s = startContract(s, best.id, scores);
  }
  // 手動学習(自動化前)
  if (!s.run) {
    const mods = computeModifiers(s);
    const scores = allScores(s);
    const affordable = modelSizes.filter(
      (m) => isModelUnlocked(s, m) && canAffordRun(s, m.id, mods),
    );
    if (affordable.length > 0) {
      const weakest = [...coreBenchmarks].sort((a, b) => scores[a.id] - scores[b.id])[0];
      const recipe = recipes.find((r) => r.focus === weakest.id)?.id ?? 'balanced';
      s = {
        ...s,
        selectedModel: affordable[affordable.length - 1].id,
        selectedRecipe: averageCoreScore(scores) < 3 ? 'balanced' : recipe,
      };
      s = startRun(s, mods);
    }
  }
  return s;
}

function simulate(bot: BotConfig) {
  let s = createInitialState(0, 12345);
  const milestones: [string, number][] = [];
  const mark = (name: string, t: number) => {
    if (!milestones.some(([n]) => n === name)) milestones.push([name, t]);
  };
  const dt = 1;
  let lastAvg = 0;
  let stagnantSince = 0;
  let firstPrestigeAt = -1;
  for (let t = 0; t < bot.maxHours * 3600; t += dt) {
    if (bot.isActive(t)) {
      const clicks = bot.clicksPerSecond(t);
      for (let c = 0; c < clicks; c++) s = collectData(s);
      s = playerTurn(s);
    } else if (s.pendingEvent) {
      // 放置中のイベントはそのまま(次にログインしたときに処理)
    }
    s = tick(s, dt);
    const scores = allScores(s);
    if ((s.generators.crawler ?? 0) > 0) mark('最初の自動化(クロールくん)', t);
    if (s.upgrades.includes('auto_retrain')) mark('自動再学習スクリプト', t);
    for (const u of unlocks) if (s.unlocks.includes(u.id)) mark(`解放: ${u.name}`, t);
    for (const b of benchmarks) {
      if (b.optional) continue;
      if (scores[b.id] >= b.humanAverage) mark(`${b.name} 人間平均`, t);
    }
    if (canPrestige(scores)) mark('世代交代が可能に', t);
    if (s.persistent.firstAgi) {
      mark('AGI到達', t);
      break;
    }
    // 世代交代: 停滞したら実行
    if (bot.isActive(t) && canPrestige(scores)) {
      const avg = averageCoreScore(scores);
      if (avg > lastAvg + 0.5) {
        lastAvg = avg;
        stagnantSince = t;
      } else if (t - stagnantSince > 20 * 60) {
        const gain = insightGain(s, scores, computeModifiers(s));
        s = prestige(s);
        if (firstPrestigeAt < 0) firstPrestigeAt = t;
        mark(`世代交代 → 第${s.persistent.generation}世代 (+${gain})`, t);
        lastAvg = 0;
        stagnantSince = t;
      }
    }
    if (t % 3600 === 0 && process.env.SIM_VERBOSE) {
      console.log(
        fmt(t),
        `gen${s.persistent.generation}`,
        coreBenchmarks.map((b) => `${b.id}:${scores[b.id].toFixed(1)}`).join(' '),
        `funds:${s.resources.funds.toExponential(2)}`,
      );
    }
  }
  const scores = allScores(s);
  console.log(`\n=== ${bot.name} ===`);
  for (const [name, t] of milestones) console.log(`${fmt(t).padStart(12)}  ${name}`);
  console.log(
    '最終スコア:',
    coreBenchmarks.map((b) => `${b.name} ${scores[b.id].toFixed(1)}`).join(' / '),
  );
  console.log('世代:', s.persistent.generation, '学習ラン:', s.persistent.lifetime.runs);
  return milestones;
}

function check(milestones: [string, number][], name: string, maxSec: number, minSec = 0) {
  const m = milestones.find(([n]) => n.startsWith(name));
  if (!m) return `✗ ${name}: 未到達(目標 ${fmt(minSec)}〜${fmt(maxSec)})`;
  const ok = m[1] <= maxSec && m[1] >= minSec;
  return `${ok ? '✓' : '✗'} ${name}: ${fmt(m[1])}(目標 ${fmt(minSec)}〜${fmt(maxSec)})`;
}

const maxHours = Number(process.env.SIM_HOURS ?? 24 * 7);

const active = simulate({
  name: '最適に近い購入戦略(1日8時間プレイ、それ以外は放置)',
  isActive: (t) => t % 86400 < 8 * 3600 || t % 300 === 0,
  clicksPerSecond: (t) => (t < 1800 ? 4 : 0),
  maxHours,
});
const idle = simulate({
  name: 'ほぼ放置(30分ごとに確認)',
  isActive: (t) => t < 600 || t % 1800 === 0,
  clicksPerSecond: (t) => (t < 600 ? 2 : 0),
  maxHours,
});

console.log('\n=== 目標との比較(最適に近い戦略) ===');
console.log(check(active, '最初の自動化', 10 * 60));
console.log(check(active, '世代交代が可能に', 4 * 3600, 2 * 3600));
console.log(check(active, 'AGI到達', 14 * 86400, 1 * 86400));
console.log('\n=== 目標との比較(ほぼ放置) ===');
console.log(check(idle, '最初の自動化', 10 * 60));
console.log(check(idle, 'AGI到達', 30 * 86400, 2 * 86400));
console.log(`\n(tickSeconds=${balance.tickSeconds}, シミュレーション上限 ${maxHours} 時間)`);
