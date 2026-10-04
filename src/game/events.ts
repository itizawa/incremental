import { balance } from '../data/balance';
import { eventById, events, type EventEffect, type EventDef } from '../data/events';
import { news } from '../data/news';
import { evaluate, type EvalContext } from './conditions';
import { D } from './decimal';
import { addResources } from './economy';
import { addLog } from './log';
import type { Rates } from './economy';
import type { Modifiers } from './modifiers';
import { Rng } from './rng';
import { benchDifficulty, visibleBenchmarks } from './scores';
import type { BenchmarkId, GameState } from './types';
import { ja } from '../i18n/ja';

/** 安全性スコアが低いほど炎上系イベントが起きやすい */
export function flameMultiplier(safetyScore: number, mods: Modifiers): number {
  const { safeScore, maxMult } = balance.flame;
  const base =
    safetyScore >= safeScore ? 1 : 1 + (maxMult - 1) * (1 - Math.max(0, safetyScore) / safeScore);
  return base * mods.flameChanceMult;
}

export function eventWeight(def: EventDef, safetyScore: number, mods: Modifiers): number {
  return def.flame ? def.weight * flameMultiplier(safetyScore, mods) : def.weight;
}

export function eligibleEvents(ctx: EvalContext): EventDef[] {
  const { state } = ctx;
  return events.filter(
    (e) => (state.eventCooldowns[e.id] ?? 0) <= 0 && (!e.condition || evaluate(e.condition, ctx)),
  );
}

export function nextEventDelay(rng: Rng): number {
  const { meanInterval, minInterval } = balance.events;
  return minInterval + rng.next() * 2 * (meanInterval - minInterval);
}

export function pickEvent(ctx: EvalContext, mods: Modifiers, rng: Rng): EventDef | null {
  const safety = ctx.scores.safety;
  return rng.pickWeighted(eligibleEvents(ctx), (e) => eventWeight(e, safety, mods));
}

/** イベントの抽選と冷却時間の更新(オンライン時のみ呼ぶ) */
export function updateEvents(
  state: GameState,
  dt: number,
  ctx: EvalContext,
  mods: Modifiers,
  rng: Rng,
): GameState {
  const cooldowns: Record<string, number> = {};
  for (const [id, t] of Object.entries(state.eventCooldowns)) {
    if (t - dt > 0) cooldowns[id] = t - dt;
  }
  let next: GameState = { ...state, eventCooldowns: cooldowns };
  if (next.pendingEvent) return next;
  const timer = next.eventTimer - dt;
  if (timer > 0) return { ...next, eventTimer: timer };
  const def = pickEvent({ ...ctx, state: next }, mods, rng);
  next = { ...next, eventTimer: nextEventDelay(rng) };
  if (!def) return next;
  next = {
    ...next,
    pendingEvent: { id: def.id },
    eventCooldowns: { ...next.eventCooldowns, [def.id]: def.cooldown },
  };
  return addLog(next, 'event', `${def.icon} ${def.title}`);
}

export function applyEventEffect(
  state: GameState,
  effect: EventEffect,
  rates: Rates,
  mods: Modifiers,
): GameState {
  switch (effect.type) {
    case 'resourceFraction': {
      const amount = state.resources[effect.resource].mul(Math.abs(effect.fraction));
      return addResources(state, {
        [effect.resource]: effect.fraction < 0 ? amount.neg() : amount,
      });
    }
    case 'resourceSeconds':
      return addResources(state, { [effect.resource]: D(rates[effect.resource] * effect.seconds) });
    case 'buff':
      return {
        ...state,
        buffs: [
          ...state.buffs.filter((b) => b.label !== effect.label),
          {
            id: `${effect.label}-${state.logSeq}`,
            label: effect.label,
            effects: effect.effects,
            remaining: effect.duration,
          },
        ],
      };
    case 'progress': {
      const targets: BenchmarkId[] =
        effect.bench === 'all' ? visibleBenchmarks(mods).map((b) => b.id) : [effect.bench];
      const progress = { ...state.progress };
      for (const id of targets) {
        const current = progress[id] ?? 0;
        // 進捗0でも効くように、難易度の1%を下限として扱う
        const base = Math.max(current, benchDifficulty(state, id) * 0.01);
        progress[id] = Math.max(0, current + base * effect.fraction);
      }
      return { ...state, progress };
    }
    case 'flame':
      return {
        ...state,
        stats: { ...state.stats, flames: state.stats.flames + 1 },
        persistent: {
          ...state.persistent,
          lifetime: {
            ...state.persistent.lifetime,
            flames: state.persistent.lifetime.flames + 1,
          },
        },
      };
  }
}

/** イベントの選択肢を選ぶ */
export function resolveEvent(
  state: GameState,
  choiceIndex: number,
  rates: Rates,
  mods: Modifiers,
): GameState {
  if (!state.pendingEvent) return state;
  const def = eventById[state.pendingEvent.id];
  const choice = def?.choices[choiceIndex];
  if (!def || !choice) return { ...state, pendingEvent: null };
  const rng = new Rng(state.rngSeed);
  const luck = mods.eventLuck;
  const outcome = rng.pickWeighted(choice.outcomes, (o) => o.weight * (o.good ? 1 + luck * 3 : 1));
  let next: GameState = {
    ...state,
    pendingEvent: null,
    rngSeed: rng.seed,
    stats: { ...state.stats, events: state.stats.events + 1 },
    persistent: {
      ...state.persistent,
      lifetime: { ...state.persistent.lifetime, events: state.persistent.lifetime.events + 1 },
    },
  };
  if (!outcome) return next;
  for (const e of outcome.effects) next = applyEventEffect(next, e, rates, mods);
  const isFlame = outcome.effects.some((e) => e.type === 'flame');
  return addLog(next, isFlame ? 'flame' : 'event', `${def.icon} ${outcome.text}`, true);
}

export function eligibleNews(ctx: EvalContext): string[] {
  return news.filter((n) => !n.condition || evaluate(n.condition, ctx)).map((n) => n.text);
}

export function updateNews(state: GameState, dt: number, ctx: EvalContext, rng: Rng): GameState {
  const timer = state.newsTimer - dt;
  if (timer > 0) return { ...state, newsTimer: timer };
  const pool = eligibleNews(ctx).filter((t) => t !== state.news?.text);
  const text = pool.length > 0 ? pool[Math.floor(rng.next() * pool.length)] : ja.news.fallback;
  return { ...state, newsTimer: balance.news.interval, news: { text, time: state.lastUpdate } };
}
