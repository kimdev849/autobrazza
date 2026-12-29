/**
 * Base PostgreSQL locale de DÉVELOPPEMENT uniquement (sans Supabase).
 * PGlite = PostgreSQL réel compilé en WebAssembly, exposé en TCP via pglite-socket
 * pour que le backend (node-postgres) s'y connecte exactement comme à Supabase.
 *
 * Lancer : npm run db:local   (puis npm run server dans un autre terminal)
 * Données conservées dans server/.pgdata (ignoré par Git).
 */
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import path from "path";

const dir = path.join(process.cwd(), "server", ".pgdata");
const port = Number(process.env.DEV_DB_PORT) || 55432;

const db = await PGlite.create({ dataDir: dir });
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 5 });
await server.start();
console.log(
  `[devdb] PostgreSQL local (PGlite) prêt sur 127.0.0.1:${port}\n` +
    `[devdb] DATABASE_URL=postgres://postgres:postgres@127.0.0.1:${port}/postgres`,
);

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    await server.stop();
    await db.close();
  } catch {
    /* ignore */
  }
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
await new Promise(() => {});
