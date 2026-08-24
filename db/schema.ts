import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const drugDetailCache = sqliteTable('drug_detail_cache', {
  cacheKey: text('cache_key').primaryKey(),
  query: text('query').notNull(),
  sectionKey: text('section_key').notNull(),
  language: text('language').notNull(),
  audience: text('audience').notNull(),
  markdown: text('markdown').notNull(),
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  sourcesJson: text('sources_json').notNull(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
}, (table) => [
  index('idx_drug_detail_cache_expires_at').on(table.expiresAt),
]);
