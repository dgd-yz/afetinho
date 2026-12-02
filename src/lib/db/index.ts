import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type DB = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __afetoPool?: Pool; __afetoDb?: DB };

function create(): DB {
  const pool =
    globalForDb.__afetoPool ??
    new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
  globalForDb.__afetoPool = pool;
  return drizzle(pool, { schema });
}

export const db: DB = globalForDb.__afetoDb ?? create();
globalForDb.__afetoDb = db;

export { schema };
