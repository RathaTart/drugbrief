import { env } from 'cloudflare:workers';

export type StoredDrugDetail = {
  markdown: string;
  provider: string;
  model: string;
  sources: Array<{ title: string; url: string; publisher: string }>;
};

let schemaReady: Promise<void> | null = null;

function getDatabase() {
  if (!env.DB) throw new Error('Cloudflare D1 binding `DB` is unavailable');
  return env.DB;
}

async function ensureSchema() {
  if (!schemaReady) {
    const database = getDatabase();
    schemaReady = database.batch([
      database.prepare(`CREATE TABLE IF NOT EXISTS drug_detail_cache (
        cache_key TEXT PRIMARY KEY NOT NULL,
        query TEXT NOT NULL,
        section_key TEXT NOT NULL,
        language TEXT NOT NULL,
        audience TEXT NOT NULL,
        markdown TEXT NOT NULL,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        sources_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      )`),
      database.prepare('CREATE INDEX IF NOT EXISTS idx_drug_detail_cache_expires_at ON drug_detail_cache (expires_at)'),
      database.prepare('PRAGMA optimize'),
    ]).then(() => undefined);
  }
  return schemaReady;
}

export async function readDrugDetail(cacheKey: string): Promise<(StoredDrugDetail & { expiresAt: number }) | null> {
  await ensureSchema();
  const row = await getDatabase().prepare(
    'SELECT markdown, provider, model, sources_json, expires_at FROM drug_detail_cache WHERE cache_key = ? AND expires_at > ?',
  ).bind(cacheKey, Date.now()).first<{ markdown: string; provider: string; model: string; sources_json: string; expires_at: number }>();
  if (!row) return null;
  try {
    return { markdown: row.markdown, provider: row.provider, model: row.model, sources: JSON.parse(row.sources_json), expiresAt: row.expires_at };
  } catch {
    return null;
  }
}

export async function writeDrugDetail(
  cacheKey: string,
  identity: { query: string; sectionKey: string; language: string; audience: string },
  detail: StoredDrugDetail,
  expiresAt: number,
) {
  await ensureSchema();
  const now = Date.now();
  await getDatabase().prepare(`INSERT INTO drug_detail_cache (
    cache_key, query, section_key, language, audience, markdown, provider, model, sources_json, created_at, expires_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(cache_key) DO UPDATE SET
    markdown = excluded.markdown,
    provider = excluded.provider,
    model = excluded.model,
    sources_json = excluded.sources_json,
    created_at = excluded.created_at,
    expires_at = excluded.expires_at`).bind(
    cacheKey, identity.query, identity.sectionKey, identity.language, identity.audience,
    detail.markdown, detail.provider, detail.model, JSON.stringify(detail.sources), now, expiresAt,
  ).run();
  await getDatabase().prepare('DELETE FROM drug_detail_cache WHERE expires_at <= ?').bind(now).run();
}
