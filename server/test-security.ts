/**
 * Tests de sécurité de l'authentification administrateur.
 * Usage : TEST_API_URL=http://127.0.0.1:3001 bun run server/test-security.ts
 * Aucun véhicule, paramètre ou compte n'est créé/supprimé. Seule la version de session
 * du compte admin est incrémentée lors du test de déconnexion (comportement attendu).
 */
import { signToken } from "./auth";
import { pool } from "./db";

const B = (process.env.TEST_API_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
const email = process.env.ADMIN_EMAIL || "";
const password = process.env.ADMIN_PASSWORD || "";
if (!email || !password) throw new Error("ADMIN_EMAIL / ADMIN_PASSWORD requis dans .env");

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) {
    pass++;
    console.log(`  OK  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}`, extra !== undefined ? JSON.stringify(extra).slice(0, 200) : "");
  }
}

async function req(path: string, opts: any = {}) {
  const r = await fetch(B + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  return { status: r.status, data: await r.json().catch(() => null) as any };
}

const json = (body: unknown) => JSON.stringify(body);
const bearer = (token: string) => ({ Authorization: "Bearer " + token });

async function login() {
  return req("/api/auth/login", { method: "POST", body: json({ email, password }) });
}

console.log("1. Accès administrateur sans authentification");
for (const [method, path, body] of [
  ["GET", "/api/auth/me", undefined],
  ["GET", "/api/users", undefined],
  ["GET", "/api/stats", undefined],
  ["GET", "/api/assistant/leads", undefined],
  ["GET", "/api/faqs/all", undefined],
  ["POST", "/api/vehicles", "{}"],
  ["PUT", "/api/settings", "{}"],
  ["POST", "/api/auth/logout", undefined],
  ["POST", "/api/auth/change-password", "{}"],
] as const) {
  const r = await req(path, { method, body });
  check(`${method} ${path} refusé sans jeton (401)`, r.status === 401, r.status);
}

console.log("2. Jetons invalides");
const garbage = await req("/api/auth/me", { headers: bearer("jeton-invalide") });
check("jeton aléatoire refusé (401)", garbage.status === 401);

const okLogin = await login();
check("connexion admin réussie (200 + jeton)", okLogin.status === 200 && !!okLogin.data?.token, okLogin.status);
const token: string = okLogin.data?.token || "";

if (token) {
  const tampered = token.slice(0, -2) + (token.endsWith("aa") ? "bb" : "aa");
  const tamperedRes = await req("/api/auth/me", { headers: bearer(tampered) });
  check("jeton modifié refusé (401)", tamperedRes.status === 401);

  const now = Math.floor(Date.now() / 1000);
  const expired = signToken({ sub: 1, email, role: "admin", sv: 0, exp: now - 60 });
  const expiredRes = await req("/api/auth/me", { headers: bearer(expired) });
  check("jeton expiré refusé (401)", expiredRes.status === 401);

  const noVersion = signToken({ sub: 1, email, role: "admin", exp: now + 3600 });
  const noVersionRes = await req("/api/auth/me", { headers: bearer(noVersion) });
  check("jeton sans version de session refusé (401)", noVersionRes.status === 401);

  const badRole = signToken({ sub: 1, email, role: "editor", sv: 0, exp: now + 3600 });
  const badRoleRes = await req("/api/auth/me", { headers: bearer(badRole) });
  check("jeton avec rôle non admin refusé (401)", badRoleRes.status === 401);
}

console.log("3. Administrateur connecté");
const me = await req("/api/auth/me", { headers: bearer(token) });
check("session valide acceptée (/api/auth/me 200)", me.status === 200 && me.data?.user?.role === "admin", me.status);
const users = await req("/api/users", { headers: bearer(token) });
check("route admin autorisée avec session valide (200)", users.status === 200);

const wrongCurrent = await req("/api/auth/change-password", {
  method: "POST",
  headers: bearer(token),
  body: json({ currentPassword: "Mauvais-Mot-De-Passe-123", newPassword: "Nouveau-Mot-De-Passe-123" }),
});
check("changement de mot de passe refusé si ancien mot de passe incorrect (400)", wrongCurrent.status === 400, wrongCurrent.status);

console.log("4. Déconnexion et invalidation serveur");
const logout = await req("/api/auth/logout", { method: "POST", headers: bearer(token) });
check("déconnexion acceptée (200)", logout.status === 200, logout.status);
const afterLogoutMe = await req("/api/auth/me", { headers: bearer(token) });
check("ancien jeton refusé après déconnexion (/api/auth/me 401)", afterLogoutMe.status === 401, afterLogoutMe.status);
const afterLogoutUsers = await req("/api/users", { headers: bearer(token) });
check("ancien jeton refusé sur route admin après déconnexion (401)", afterLogoutUsers.status === 401, afterLogoutUsers.status);

const relogin = await login();
check("reconnexion possible après déconnexion (200)", relogin.status === 200 && !!relogin.data?.token, relogin.status);
if (relogin.data?.token) {
  const me2 = await req("/api/auth/me", { headers: bearer(relogin.data.token) });
  check("nouvelle session valide après reconnexion (200)", me2.status === 200);
}

console.log(`\nRésultat : ${pass} réussis, ${fail} échoués`);
await pool.end().catch(() => {});
process.exit(fail === 0 ? 0 : 1);
