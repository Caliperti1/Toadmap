/**
 * Drizzle mappings for records, workspace and audit. Physical generated columns,
 * deferred foreign keys and ownership triggers also live in db/*.sql; this file
 * alone is not the complete database schema.
 */
import { pgTable, text, integer, jsonb, timestamp, bigserial } from 'drizzle-orm/pg-core';
import type {WorkspaceInfo} from '../src/workspace';
import type { Item } from '../src/model';
export const records = pgTable('planning_record', {
  id: text().primaryKey(),
  kind: text().notNull(),
  title: text().notNull(),
  notes: text().notNull(),
  manifest: text(),
  data: jsonb().$type<Item['data']>().notNull()
});
export const workspace = pgTable('workspace', {
  id: integer().primaryKey(),
  version: integer().notNull(),
  schemaVersion: integer('schema_version').notNull(),
  info: jsonb().$type<WorkspaceInfo>()
});
export const audit = pgTable('audit_event', {
  seq: bigserial({
    mode: 'number'
  }).primaryKey(),
  at: timestamp({
    withTimezone: true,
    mode: 'string'
  }).notNull(),
  action: text().notNull(),
  item: text().notNull(),
  title: text().notNull(),
  before: jsonb(),
  after: jsonb()
});
