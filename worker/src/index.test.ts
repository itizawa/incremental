// @vitest-environment node
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { encodeResultCode } from '../../src/shared/resultCode';
import worker, { type D1Database, type Env } from './index';
import { rules } from './validate';

/** node:sqlite で D1 の必要な部分だけを再現する */
function fakeD1(): D1Database {
  const db = new DatabaseSync(':memory:');
  const stmt = (query: string, values: unknown[] = []) => ({
    bind: (...v: unknown[]) => stmt(query, v),
    first: async <T>() => (db.prepare(query).get(...(values as never[])) as T) ?? null,
    all: async <T>() => ({ results: db.prepare(query).all(...(values as never[])) as T[] }),
    run: async () => db.prepare(query).run(...(values as never[])),
  });
  return {
    prepare: (q) => stmt(q),
    batch: async (statements) => Promise.all(statements.map((s) => s.run())),
  };
}

const code = (t: number, a = Date.now() - 1000) =>
  encodeResultCode({ v: '1.0.0', m: 'realTime', t, g: 3, a });

let env: Env;
const call = (path: string, init?: RequestInit, ip = '1.2.3.4') =>
  worker.fetch(
    new Request(`https://example.com${path}`, {
      ...init,
      headers: { 'cf-connecting-ip': ip, 'content-type': 'application/json' },
    }),
    env,
  );
const post = (nickname: string, c: string, ip?: string) =>
  call('/api/scores', { method: 'POST', body: JSON.stringify({ nickname, code: c }) }, ip);

describe('ランキング API', () => {
  beforeEach(() => {
    env = { DB: fakeD1(), ASSETS: { fetch: async () => new Response('game') } };
  });

  it('送信した記録が順位つきで一覧に出る', async () => {
    const slow = await post('おそい', code(rules.minTimeMs + 5000), '1.1.1.1');
    expect(slow.status).toBe(201);
    expect(await slow.json()).toEqual({ ok: true, rank: 1 });
    const fast = await post('はやい', code(rules.minTimeMs + 1000), '2.2.2.2');
    expect(await fast.json()).toEqual({ ok: true, rank: 1 });

    const res = await call('/api/scores?version=1.0.0&metric=realTime');
    const { scores } = (await res.json()) as { scores: { nickname: string }[] };
    expect(scores.map((s) => s.nickname)).toEqual(['はやい', 'おそい']);
  });

  it('同じ結果コードの二重送信と連続送信を拒否する', async () => {
    const c = code(rules.minTimeMs + 1000);
    expect((await post('a', c, '1.1.1.1')).status).toBe(201);
    expect((await post('a', c, '2.2.2.2')).status).toBe(409);
    expect((await post('b', code(rules.minTimeMs + 2000), '1.1.1.1')).status).toBe(429);
  });

  it('不正な送信は 400', async () => {
    const res = await post('a', code(1000));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'time too short' });
  });

  it('/api 以外はゲーム本体を返す', async () => {
    expect(await (await call('/')).text()).toBe('game');
    expect((await call('/api/unknown')).status).toBe(404);
  });
});
