import { Pool, PoolClient, QueryResult } from "pg";

export const db = new Pool({
  user: process.env.POSTGRES_USER,
  database: process.env.POSTGRES_DB,
  password: process.env.POSTGRES_PASSWORD,
  port: Number(process.env.POSTGRES_PORT),
  host: process.env.POSTGRES_HOST,
  ssl: process.env.DEBUG !== "TRUE",
});

// Helper to convert SQLite ? placeholders to Postgres $n placeholders
function convertQuery(sql: string): string {
  let paramIndex = 1;
  return sql.replace(/\?/g, () => `$${paramIndex++}`);
}

export async function initDatabase() {
  // This is now a no-op for the app, but we can keep the function signature
  // to avoid breaking imports immediately, or we can remove it.
  // The plan said to remove auto-init from API routes, so we can probably remove this 
  // or keep it ensuring it does nothing if called.
  // Ideally, valid table creation SQL should be moved to a script.
  console.log("initDatabase called - skipping auto-initialization");
}
