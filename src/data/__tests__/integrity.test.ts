import { describe, expect, it } from 'vitest';
import type { Condition, Effect } from '../../game/types';
import { achievements } from '../achievements';
import { benchmarkById, benchmarks } from '../benchmarks';
import { contracts } from '../contracts';
import { events } from '../events';
import { generatorById, generators } from '../generators';
import { insightTree, treeNodeById } from '../insightTree';
import { news } from '../news';
import { modelSizes, recipeById, recipes } from '../training';
import { unlockById, unlocks } from '../unlocks';
import { upgradeById, upgrades } from '../upgrades';

function unique(ids: string[]) {
  return new Set(ids).size === ids.length;
}

function checkCondition(c: Condition, path: string): string[] {
  const errors: string[] = [];
  switch (c.type) {
    case 'score':
      if (!benchmarkById[c.bench]) errors.push(`${path}: bench ${c.bench}`);
      break;
    case 'generator':
      if (!generatorById[c.id]) errors.push(`${path}: generator ${c.id}`);
      break;
    case 'upgrade':
      if (!upgradeById[c.id]) errors.push(`${path}: upgrade ${c.id}`);
      break;
    case 'unlock':
      if (!unlockById[c.id]) errors.push(`${path}: unlock ${c.id}`);
      break;
    case 'tree':
      if (!treeNodeById[c.id]) errors.push(`${path}: tree ${c.id}`);
      break;
    case 'modelSize':
      if (!modelSizes.some((m) => m.id === c.id)) errors.push(`${path}: model ${c.id}`);
      break;
    case 'all':
    case 'any':
      c.of.forEach((x, i) => errors.push(...checkCondition(x, `${path}.${i}`)));
      break;
    case 'not':
      errors.push(...checkCondition(c.of, `${path}.not`));
      break;
  }
  return errors;
}

function checkEffect(e: Effect, path: string): string[] {
  if (e.type === 'genMult' && !generatorById[e.id]) return [`${path}: generator ${e.id}`];
  if (e.type === 'benchMult' && !benchmarkById[e.bench]) return [`${path}: bench ${e.bench}`];
  return [];
}

describe('データ定義の整合性', () => {
  it('ID が重複していない', () => {
    expect(unique(generators.map((x) => x.id))).toBe(true);
    expect(unique(benchmarks.map((x) => x.id))).toBe(true);
    expect(unique(upgrades.map((x) => x.id))).toBe(true);
    expect(unique(unlocks.map((x) => x.id))).toBe(true);
    expect(unique(modelSizes.map((x) => x.id))).toBe(true);
    expect(unique(recipes.map((x) => x.id))).toBe(true);
    expect(unique(insightTree.map((x) => x.id))).toBe(true);
    expect(unique(achievements.map((x) => x.id))).toBe(true);
    expect(unique(events.map((x) => x.id))).toBe(true);
    expect(unique(contracts.map((x) => x.id))).toBe(true);
  });

  it('参照切れがない', () => {
    const errors: string[] = [];
    for (const g of generators) {
      if (g.unlock && !unlockById[g.unlock]) errors.push(`generator ${g.id}: unlock ${g.unlock}`);
      g.perUnitEffects?.forEach((e) => errors.push(...checkEffect(e, `generator ${g.id}`)));
    }
    for (const m of modelSizes) {
      if (m.unlock && !unlockById[m.unlock]) errors.push(`model ${m.id}: unlock ${m.unlock}`);
    }
    for (const r of recipes) {
      if (r.focus && !benchmarkById[r.focus]) errors.push(`recipe ${r.id}: focus ${r.focus}`);
    }
    for (const u of upgrades) {
      if (u.requires) errors.push(...checkCondition(u.requires, `upgrade ${u.id}`));
      u.effects.forEach((e) => errors.push(...checkEffect(e, `upgrade ${u.id}`)));
    }
    for (const c of contracts) {
      if (!benchmarkById[c.bench]) errors.push(`contract ${c.id}: bench ${c.bench}`);
      if (c.requires) errors.push(...checkCondition(c.requires, `contract ${c.id}`));
    }
    for (const u of unlocks) errors.push(...checkCondition(u.condition, `unlock ${u.id}`));
    for (const n of insightTree) {
      n.requires.forEach((r) => {
        if (!treeNodeById[r]) errors.push(`tree ${n.id}: requires ${r}`);
      });
      n.effects.forEach((e) => errors.push(...checkEffect(e, `tree ${n.id}`)));
    }
    for (const a of achievements)
      errors.push(...checkCondition(a.condition, `achievement ${a.id}`));
    for (const e of events) {
      if (e.condition) errors.push(...checkCondition(e.condition, `event ${e.id}`));
      for (const c of e.choices) {
        for (const o of c.outcomes) {
          for (const eff of o.effects) {
            if (eff.type === 'buff')
              eff.effects.forEach((x) => errors.push(...checkEffect(x, `event ${e.id}`)));
            if (eff.type === 'progress' && eff.bench !== 'all' && !benchmarkById[eff.bench]) {
              errors.push(`event ${e.id}: bench ${eff.bench}`);
            }
          }
        }
      }
    }
    news.forEach((n, i) => n.condition && errors.push(...checkCondition(n.condition, `news ${i}`)));
    expect(errors).toEqual([]);
  });

  it('各ベンチマークに重点レシピがある', () => {
    for (const b of benchmarks) expect(recipes.some((r) => r.focus === b.id)).toBe(true);
    expect(recipeById.balanced.focus).toBeNull();
  });

  it('コンテンツ量が要件を満たす', () => {
    expect(generators.length).toBeGreaterThanOrEqual(12);
    expect(benchmarks.filter((b) => !b.optional)).toHaveLength(6);
    expect(upgrades.length).toBeGreaterThanOrEqual(30);
    expect(insightTree.length).toBeGreaterThanOrEqual(20);
    expect(achievements.length).toBeGreaterThanOrEqual(40);
    expect(events.length).toBeGreaterThanOrEqual(20);
    expect(news.length).toBeGreaterThanOrEqual(60);
  });

  it('人間平均 < 人間トップ', () => {
    for (const b of benchmarks) expect(b.humanAverage).toBeLessThan(b.humanTop);
  });

  it('ひらめきツリーは循環しない', () => {
    const visiting = new Set<string>();
    const done = new Set<string>();
    const visit = (id: string): boolean => {
      if (done.has(id)) return true;
      if (visiting.has(id)) return false;
      visiting.add(id);
      const ok = treeNodeById[id].requires.every(visit);
      visiting.delete(id);
      done.add(id);
      return ok;
    };
    expect(insightTree.every((n) => visit(n.id))).toBe(true);
  });
});
