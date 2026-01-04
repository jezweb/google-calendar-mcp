/**
 * Drizzle ORM D1 Database Setup
 *
 * Factory pattern for Cloudflare Workers - D1 binding not available at module level
 */
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from './schema';

export type Database = DrizzleD1Database<typeof schema>;

/**
 * Create a Drizzle database instance from D1 binding
 * Call this in request handlers, not at module level
 */
export function createDatabase(d1: D1Database): Database {
  return drizzle(d1, { schema });
}

export { schema };
