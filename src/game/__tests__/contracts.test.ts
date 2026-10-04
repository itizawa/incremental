import { describe, expect, it } from 'vitest';
import { balance } from '../../data/balance';
import { contractById } from '../../data/contracts';
import { buyUpgrade } from '../actions';
import {
  availableContracts,
  contractReward,
  startContract,
  updateContracts,
  workOnContract,
} from '../contracts';
import { D } from '../decimal';
import { productionRates } from '../economy';
import { computeModifiers } from '../modifiers';
import { allScores } from '../scores';
import { tick } from '../tick';
import type { GameState } from '../types';
import { newGame, rich } from './helpers';

function withData(state: GameState, data: number, compute = 0): GameState {
  return { ...state, resources: { ...state.resources, data: D(data), compute: D(compute) } };
}

describe('受託開発', () => {
  it('最初はチラシ案件だけ受けられ、大型案件は条件を満たすまで出ない', () => {
    const s = newGame();
    expect(availableContracts(s, allScores(s)).map((c) => c.id)).toEqual(['flyer']);
  });

  it('受注で資源を前払いし、納期が来ると資金が入る', () => {
    let s = withData(newGame(), 15);
    s = startContract(s, 'flyer', allScores(s));
    expect(s.contract).toEqual({ id: 'flyer', elapsed: 0 });
    expect(s.resources.data.toNumber()).toBe(5);
    // 進行中は別の案件を受けられない
    expect(startContract(s, 'flyer', allScores(s))).toBe(s);

    const before = s.resources.funds.toNumber();
    s = tick(s, contractById.flyer.duration);
    expect(s.contract).toBeNull();
    expect(s.resources.funds.toNumber()).toBeGreaterThanOrEqual(before + contractById.flyer.reward);
    expect(s.persistent.lifetime.contracts).toBe(1);
    expect(s.stats.contracts).toBe(1);
  });

  it('資源が足りなければ受注できない', () => {
    const s = withData(newGame(), 5);
    expect(startContract(s, 'flyer', allScores(s))).toBe(s);
  });

  it('「手伝う」で納期が縮む', () => {
    let s = withData(newGame(), 10);
    s = startContract(s, 'flyer', allScores(s));
    s = workOnContract(workOnContract(s));
    expect(s.contract?.elapsed).toBe(2 * balance.contracts.workSeconds);
    // 納期を超えては進まない
    for (let i = 0; i < 100; i++) s = workOnContract(s);
    expect(s.contract?.elapsed).toBe(contractById.flyer.duration);
    expect(workOnContract({ ...s, contract: null }).contract).toBeNull();
  });

  it('報酬は担当ベンチマークのスコアと資金収入で増える', () => {
    const s = newGame();
    const mods = computeModifiers(s);
    const scores = allScores(s);
    const rates = productionRates(s, mods, scores);
    const def = contractById.flyer;
    const base = contractReward(def, mods, scores, rates);
    const smarter = contractReward(def, mods, { ...scores, lang: 50 }, rates);
    const richer = contractReward(def, mods, scores, { ...rates, funds: rates.funds + 10 });
    expect(smarter).toBeGreaterThan(base);
    expect(richer).toBeCloseTo(base + 10 * def.duration * balance.contracts.incomeShare);
  });

  it('自動受注があれば資源が続く限り同じ案件を繰り返す', () => {
    let s = rich(newGame(), 1e6);
    s = buyUpgrade(
      {
        ...s,
        persistent: { ...s.persistent, lifetime: { ...s.persistent.lifetime, contracts: 10 } },
      },
      'auto_contract',
    );
    expect(s.upgrades).toContain('auto_contract');
    s = withData(s, 35);
    s = startContract(s, 'flyer', allScores(s));
    const mods = computeModifiers(s);
    const scores = allScores(s);
    const rates = productionRates(s, mods, scores);
    // 35 データ → 前払い済み1件 + 再受注2件(残り5では受けられない)
    s = updateContracts(s, contractById.flyer.duration * 10, mods, scores, rates);
    expect(s.persistent.lifetime.contracts).toBe(13);
    expect(s.contract).toBeNull();
    expect(s.resources.data.toNumber()).toBe(5);
  });

  it('報酬アップグレードで報酬が増える', () => {
    let s = rich(newGame(), 1e6);
    s = {
      ...s,
      persistent: { ...s.persistent, lifetime: { ...s.persistent.lifetime, contracts: 3 } },
    };
    const scores = allScores(s);
    const before = contractReward(contractById.flyer, computeModifiers(s), scores, {
      data: 0,
      compute: 0,
      funds: 0,
    });
    s = buyUpgrade(s, 'contract_estimate');
    const after = contractReward(contractById.flyer, computeModifiers(s), scores, {
      data: 0,
      compute: 0,
      funds: 0,
    });
    expect(after).toBeCloseTo(before * 2);
  });
});
