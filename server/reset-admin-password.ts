/**
 * Réinitialisation sécurisée du mot de passe d'un administrateur.
 * Usage : bun run admin:reset
 *         bun run admin:reset -- --email=admin@autobrazza.com
 *
 * Le nouveau mot de passe est généré localement et affiché une seule fois dans le terminal.
 * Aucun mot de passe n'est écrit dans un fichier ni dans les logs.
 */
import crypto from "crypto";
import { queryOne, pool } from "./db";

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 210000, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return Buffer.from(bits).toString("hex");
}

const WEAK_PASSWORDS = new Set([
  "admin123", "admin1234", "password", "motdepasse", "123456789012", "azertyuiop12",
  "autobrazza12", "changeme1234", "administrateur",
]);

async function main() {
  const emailArg = process.argv.slice(2).find((a) => a.startsWith("--email="));
  const email = (emailArg ? emailArg.slice("--email=".length) : process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Email admin introuvable. Utilisez --email=adresse@exemple.com ou renseignez ADMIN_EMAIL.");
    process.exitCode = 1;
    return;
  }

  const row = await queryOne<{ id: number; email: string }>(
    "SELECT id, email FROM admin_users WHERE lower(email) = lower($1)",
    [email],
  );
  if (!row) {
    console.error(`Aucun administrateur avec l'email ${email}.`);
    process.exitCode = 1;
    return;
  }

  let password = process.env.ADMIN_NEW_PASSWORD || "";
  if (!password) password = crypto.randomBytes(18).toString("base64url");
  if (password.length < 12 || WEAK_PASSWORDS.has(password.toLowerCase())) {
    console.error("Mot de passe refusé : 12 caractères minimum, mot de passe unique et robuste.");
    process.exitCode = 1;
    return;
  }

  const salt = crypto.randomUUID();
  const hash = await hashPassword(password, salt);
  await queryOne(
    "UPDATE admin_users SET password_hash = $1, salt = $2, updated_at = now() WHERE id = $3 RETURNING id",
    [hash, salt, row.id],
  );

  console.log(`Mot de passe réinitialisé pour ${row.email}.`);
  if (process.env.ADMIN_NEW_PASSWORD) {
    console.log("Nouveau mot de passe pris depuis ADMIN_NEW_PASSWORD (non affiché).");
  } else {
    console.log("Nouveau mot de passe (affiché une seule fois, notez-le maintenant) :");
    console.log(password);
  }
}

try {
  await main();
} catch (err: any) {
  console.error("[reset-admin] échec :", err?.message || "erreur inconnue");
  process.exitCode = 1;
} finally {
  await pool.end().catch(() => {});
}
