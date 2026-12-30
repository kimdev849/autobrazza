import crypto from "crypto";
import { queryOne } from "./db";

const SECRET = process.env.JWT_SECRET || "";
if (!SECRET || SECRET.length < 32) {
  throw new Error(
    "JWT_SECRET manquant ou trop court (32 caractères minimum). Définissez-le dans .env (voir .env.example).",
  );
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 210000, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return Buffer.from(bits).toString("hex");
}

export async function verifyPassword(password: string, salt: string, hash: string): Promise<boolean> {
  const computed = await hashPassword(password, salt);
  const a = Buffer.from(computed, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

export function signToken(payload: Record<string, unknown>): string {
  const header = base64url(Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = base64url(Buffer.from(JSON.stringify(payload)));
  const sig = crypto.createHmac("sha256", SECRET).update(`${header}.${body}`).digest();
  return `${header}.${body}.${base64url(sig)}`;
}

export function verifyToken(token: string): Record<string, any> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expected = base64url(crypto.createHmac("sha256", SECRET).update(`${h}.${b}`).digest());
  const sa = Buffer.from(s);
  const sb = Buffer.from(expected);
  if (sa.length !== sb.length || !crypto.timingSafeEqual(sa, sb)) return null;
  try {
    const header = JSON.parse(Buffer.from(h, "base64").toString("utf8")) as Record<string, any>;
    if (header?.alg !== "HS256") return null;
    const payload = JSON.parse(Buffer.from(b, "base64").toString("utf8")) as Record<string, any>;
    // Expiration obligatoire, rôle admin obligatoire et version de session obligatoire.
    if (typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (payload.role !== "admin" || payload.sub == null) return null;
    if (typeof payload.sv !== "number") return null;
    return payload;
  } catch {
    return null;
  }
}

/** Extrait l'utilisateur admin d'une requête après vérification de la session en base, ou null. */
export async function userFromRequest(c: any): Promise<Record<string, any> | null> {
  const auth = c.req.header("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "admin") return null;
  try {
    const user = await queryOne<{ id: number; email: string; role: string; token_version: number }>(
      "SELECT id, email, role, token_version FROM admin_users WHERE id = $1",
      [payload.sub],
    );
    if (!user || user.role !== "admin") return null;
    if (Number(payload.sv) !== Number(user.token_version)) return null;
    return { sub: user.id, email: user.email, role: user.role, sv: user.token_version, exp: payload.exp };
  } catch {
    // En cas d'erreur base, on refuse l'accès (échec fermé).
    return null;
  }
}

export async function authMiddleware(c: any, next: any) {
  const user = await userFromRequest(c);
  if (!user) return c.json({ error: "Unauthorized" }, 401);
  c.set("user", user);
  return next();
}

// --- Premier administrateur : variables d'environnement uniquement, aucun mot de passe par défaut ---

const WEAK_PASSWORDS = new Set([
  "admin123", "admin1234", "password", "motdepasse", "123456789012", "azertyuiop12",
  "autobrazza12", "changeme1234", "administrateur",
]);

export async function seedFirstAdmin(): Promise<void> {
  const existing = await queryOne<{ c: number }>("SELECT COUNT(*)::int AS c FROM admin_users");
  if (existing && existing.c > 0) return;

  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || !password) {
    console.warn(
      "[auth] Aucun administrateur. Définissez ADMIN_EMAIL et ADMIN_PASSWORD dans .env puis redémarrez pour créer le premier compte.",
    );
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL invalide.");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD trop court : 12 caractères minimum, avec un mot de passe fort.");
  }
  if (WEAK_PASSWORDS.has(password.toLowerCase())) {
    throw new Error("ADMIN_PASSWORD trop faible : choisissez un mot de passe unique.");
  }
  const salt = crypto.randomUUID();
  const hash = await hashPassword(password, salt);
  await queryOne(
    "INSERT INTO admin_users (email, password_hash, salt, role) VALUES ($1, $2, $3, 'admin') ON CONFLICT (email) DO NOTHING RETURNING id",
    [email, hash, salt],
  ).then(() => undefined);
  // Ne jamais journaliser le mot de passe.
  console.log(`[auth] Premier administrateur créé : ${email}`);
}
