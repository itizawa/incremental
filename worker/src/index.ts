/**
 * ゲーム本体(静的アセット)とランキング API を配信する Worker(Cloudflare Workers + D1)
 *   POST /api/scores  { nickname, code }  → { ok, rank }
 *   GET  /api/scores?version=1.0.0&metric=realTime → { scores: [...] }
 */
import { hash53 } from '../../src/shared/resultCode';
import { schema } from './schema';
import { rules, validateSubmission } from './validate';

// Workers の型を最小限だけ定義(@cloudflare/workers-types に依存しないため)
interface D1Result<T> {
  results: T[];
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown>;
}

export interface Env {
  DB: D1Database;
  /** wrangler.jsonc の assets で配信するゲーム本体 */
  ASSETS?: { fetch(req: Request): Promise<Response> };
  /** 別オリジンから API を呼ぶときの許可リスト(カンマ区切り)。同一オリジンなら不要 */
  ALLOWED_ORIGINS?: string;
}

// テーブルは isolate ごとに一度だけ作成を試みる(IF NOT EXISTS なので何度実行しても安全)
const schemaReady = new WeakMap<D1Database, Promise<unknown>>();
function ensureSchema(db: D1Database): Promise<unknown> {
  let p = schemaReady.get(db);
  if (!p) {
    p = db.batch(schema.map((q) => db.prepare(q)));
    p.catch(() => schemaReady.delete(db));
    schemaReady.set(db, p);
  }
  return p;
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allow = allowed.length === 0 || allowed.includes(origin) ? origin || '*' : allowed[0];
  return {
    'access-control-allow-origin': allow,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    vary: 'origin',
  };
}

function json(data: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

async function getScores(url: URL, env: Env, headers: Record<string, string>) {
  const version = url.searchParams.get('version') ?? '';
  const metric = url.searchParams.get('metric') ?? 'realTime';
  if (!/^\d+\.\d+\.\d+$/.test(version)) return json({ error: 'invalid version' }, 400, headers);
  const { results } = await env.DB.prepare(
    `SELECT nickname, time_ms AS timeMs, generation, created_at AS createdAt
       FROM scores WHERE version = ? AND metric = ?
       ORDER BY time_ms ASC LIMIT ?`,
  )
    .bind(version, metric, rules.topN)
    .all<{ nickname: string; timeMs: number; generation: number; createdAt: string }>();
  return json({ scores: results }, 200, { ...headers, 'cache-control': 'public, max-age=30' });
}

async function postScore(req: Request, env: Env, headers: Record<string, string>) {
  const body = await req.json().catch(() => null);
  const v = validateSubmission(body);
  if (!v.ok) return json({ error: v.error }, 400, headers);
  const ipHash = hash53(req.headers.get('cf-connecting-ip') ?? 'unknown', 7);
  const recent = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM scores
       WHERE ip_hash = ? AND created_at > datetime('now', ?)`,
  )
    .bind(ipHash, `-${rules.rateLimitSeconds} seconds`)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) > 0) return json({ error: 'too many requests' }, 429, headers);
  const dup = await env.DB.prepare('SELECT id FROM scores WHERE code = ?').bind(v.code).first();
  if (dup) return json({ error: 'already submitted' }, 409, headers);
  await env.DB.prepare(
    `INSERT INTO scores (nickname, time_ms, generation, version, metric, achieved_at, code, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      v.nickname,
      v.payload.t,
      v.payload.g,
      v.payload.v,
      v.payload.m,
      v.payload.a,
      v.code,
      ipHash,
    )
    .run();
  const rank = await env.DB.prepare(
    'SELECT COUNT(*) + 1 AS rank FROM scores WHERE version = ? AND metric = ? AND time_ms < ?',
  )
    .bind(v.payload.v, v.payload.m, v.payload.t)
    .first<{ rank: number }>();
  return json({ ok: true, rank: rank?.rank ?? 1 }, 201, headers);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found', { status: 404 });
    }
    const headers = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      if (url.pathname === '/api/scores' && (req.method === 'GET' || req.method === 'POST')) {
        await ensureSchema(env.DB);
        return req.method === 'GET'
          ? await getScores(url, env, headers)
          : await postScore(req, env, headers);
      }
      return json({ error: 'not found' }, 404, headers);
    } catch (e) {
      console.error(e);
      return json({ error: 'internal error' }, 500, headers);
    }
  },
};
