/** ランキング用 D1 スキーマ。API が初回リクエスト時に自動で作成する */
export const schema = [
  `CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nickname TEXT NOT NULL,
    time_ms INTEGER NOT NULL,
    generation INTEGER NOT NULL,
    version TEXT NOT NULL,
    metric TEXT NOT NULL,
    achieved_at INTEGER NOT NULL,
    code TEXT NOT NULL UNIQUE,
    ip_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  'CREATE INDEX IF NOT EXISTS idx_scores_rank ON scores (version, metric, time_ms)',
  'CREATE INDEX IF NOT EXISTS idx_scores_ip ON scores (ip_hash, created_at)',
];
