import { Pool, type PoolClient, types } from "pg";
import { readFileSync, readdirSync } from "fs";
import path from "path";

// BIGINT (int8) -> number pour les compteurs (COUNT) et identifiants.
types.setTypeParser(20, (v) => Number(v));

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    "DATABASE_URL manquant. Renseignez la chaîne de connexion PostgreSQL Supabase dans .env (voir .env.example).",
  );
}

const useSsl =
  /sslmode=(require|verify)/i.test(connectionString) ||
  /supabase\.(co|com)/i.test(connectionString) ||
  connectionString.includes("pooler.supabase.com");

export const pool = new Pool({
  connectionString,
  max: Number(process.env.DB_POOL_MAX) || 5,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

pool.on("error", (err) => {
  console.error("[db] erreur de pool PostgreSQL :", err.message);
});

export type QueryResult<T> = { rows: T[]; rowCount: number };

export async function query<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool.query(sql, params);
  return res.rows as T[];
}

export async function queryOne<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

const MIGRATIONS_DIR = path.join(import.meta.dir, "migrations");

/** Applique les migrations SQL versionnées non encore jouées (dans l'ordre du nom de fichier). */
export async function migrate(): Promise<string[]> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  const applied = new Set(
    (await query<{ name: string }>("SELECT name FROM schema_migrations")).map((r) => r.name),
  );
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const done: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Verrou consultatif : évite deux migrations simultanées.
      await client.query("SELECT pg_advisory_xact_lock(424242)");
      const already = await client.query("SELECT 1 FROM schema_migrations WHERE name = $1", [file]);
      if (already.rowCount === 0) {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        done.push(file);
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw new Error(`Migration ${file} échouée : ${(err as Error).message}`);
    } finally {
      client.release();
    }
  }
  return done;
}

// Exécution directe : `bun run server/db.ts`
if (import.meta.main) {
  try {
    const applied = await migrate();
    console.log(applied.length ? `Migrations appliquées : ${applied.join(", ")}` : "Base déjà à jour.");
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}
