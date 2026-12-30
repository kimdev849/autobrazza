import { Hono } from "hono";
import { cors } from "hono/cors";
import crypto from "crypto";
import { readFileSync } from "fs";
import { migrate, query, queryOne } from "./db";
import { verifyPassword, hashPassword, signToken, authMiddleware, userFromRequest, seedFirstAdmin } from "./auth";
import { handleAssistantChat, aiConfigured } from "./assistant";
import {
  listVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getPriceHistory,
  addVehicleImages,
  updateVehicleImage,
  replaceVehicleImage,
  deleteVehicleImage,
  reorderVehicleImages,
  HttpError,
} from "./models";
import { storageMode, storageBucket, readLocalObject, publicUrl, MAX_IMAGE_BYTES } from "./storage";

const app = new Hono();

async function audit(
  adminEmail: string | null,
  action: string,
  entityType?: string,
  entityId?: number | null,
  details?: Record<string, unknown>,
) {
  try {
    await query(
      "INSERT INTO audit_logs (admin_email, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)",
      [adminEmail, action, entityType || null, entityId ?? null, details ? JSON.stringify(details) : null],
    );
  } catch (err) {
    console.error("[audit] écriture échouée :", String((err as any)?.message || err));
  }
}

const allowedOrigins = Array.from(
  new Set([
    "https://auto-brazza.onrender.com",
    ...(process.env.CORS_ORIGIN || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ]),
);

app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return null;
      if (allowedOrigins.includes(origin)) return origin;
      if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return origin;
      return null;
    },
    credentials: true,
  }),
);

// Force l'encodage UTF-8 sur toutes les réponses JSON de l'API.
app.use("*", async (c, next) => {
  await next();
  const ct = c.res.headers.get("content-type") || "";
  if (ct.includes("application/json") && !/charset=/i.test(ct)) {
    c.res.headers.set("content-type", "application/json; charset=UTF-8");
  }
});

app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status as any);
  const msg = String((err as any)?.message || err);
  if ((err as any)?.code === "23505" || (err as any)?.code === "23505") return c.json({ error: "Cette valeur existe déjà." }, 409);
  if ((err as any)?.code === "23503") return c.json({ error: "Référence liée introuvable." }, 400);
  if ((err as any)?.code === "23514") return c.json({ error: "Valeur refusée par les règles de validation." }, 400);
  console.error("[api] erreur :", msg);
  return c.json({ error: "Erreur serveur." }, 500);
});

// Fichiers locaux (développement uniquement, quand Supabase Storage n'est pas configuré)
app.get("/uploads/*", (c) => {
  const raw = c.req.path.replace(/^\/uploads\//, "");
  let storagePath: string;
  try {
    storagePath = decodeURIComponent(raw);
  } catch {
    return c.text("Not found", 404);
  }
  const buf = readLocalObject(storagePath);
  if (!buf) return c.text("Not found", 404);
  const ext = storagePath.split(".").pop()?.toLowerCase() || "jpg";
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return c.body(new Uint8Array(buf), 200, {
    "Content-Type": mime,
    "Cache-Control": "public, max-age=31536000, immutable",
  });
});

// Health
app.get("/api/health", async (c) => {
  await queryOne("SELECT 1 AS ok");
  return c.json({
    ok: true,
    db: "postgresql",
    storage: storageMode(),
    neon: {
      auth: !!process.env.NEON_AUTH_BASE_URL,
      aiGateway: !!process.env.NEON_AI_GATEWAY_BASE_URL,
      realtime: !!process.env.NEON_REALTIME_URL,
      functions: !!process.env.NEON_FUNCTION_HOST_SUFFIX,
    },
    cloudflare: !!(process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_ACCOUNT_ID),
  });
});

// Assistant commercial IA (lecture seule sur le catalogue publié, limite de débit par IP)
app.get("/api/assistant/status", (c) => c.json({ aiConfigured: aiConfigured() }));
app.post("/api/assistant/chat", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Requête invalide." }, 400);
  }
  const forwarded = c.req.header("x-forwarded-for") || "";
  const ip = (c.req.header("cf-connecting-ip") || forwarded.split(",")[0] || "local").trim() || "local";
  const res = await handleAssistantChat(body, ip);
  return c.json(res.body, res.status as any);
});

// Auth
app.post("/api/auth/login", async (c) => {
  const { email, password } = await c.req.json().catch(() => ({ email: "", password: "" }));
  const user = await queryOne("SELECT * FROM admin_users WHERE lower(email) = lower($1)", [String(email || "").trim()]);
  if (!user) return c.json({ error: "Identifiants incorrects." }, 401);
  const ok = await verifyPassword(String(password || ""), user.salt, user.password_hash);
  if (!ok) return c.json({ error: "Identifiants incorrects." }, 401);
  const token = signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    sv: Number(user.token_version) || 0,
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  });
  return c.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

app.get("/api/auth/me", authMiddleware, (c) => c.json({ user: c.get("user") }));

// Déconnexion : invalide immédiatement tous les jetons du compte côté serveur.
app.post("/api/auth/logout", authMiddleware, async (c) => {
  const authUser = c.get("user") as { sub?: number | string };
  await query(
    "UPDATE admin_users SET token_version = token_version + 1, updated_at = now() WHERE id = $1",
    [authUser.sub],
  );
  return c.json({ ok: true });
});

// Changement du mot de passe de l'administrateur connecté.
app.post("/api/auth/change-password", authMiddleware, async (c) => {
  const authUser = c.get("user") as { sub?: number | string };
  const body = await c.req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");
  if (!currentPassword || !newPassword) {
    return c.json({ error: "Mot de passe actuel et nouveau mot de passe obligatoires." }, 400);
  }
  if (newPassword.length < 12) {
    return c.json({ error: "Le nouveau mot de passe doit contenir au moins 12 caractères." }, 400);
  }
  if (newPassword === currentPassword) {
    return c.json({ error: "Choisissez un mot de passe différent de l'ancien." }, 400);
  }
  const row = await queryOne(
    "SELECT id, email, password_hash, salt FROM admin_users WHERE id = $1",
    [authUser.sub],
  );
  if (!row) return c.json({ error: "Compte introuvable." }, 404);
  const ok = await verifyPassword(currentPassword, row.salt, row.password_hash);
  if (!ok) return c.json({ error: "Mot de passe actuel incorrect." }, 400);
  const salt = crypto.randomUUID();
  const hash = await hashPassword(newPassword, salt);
  const updated = await queryOne<{ token_version: number }>(
    "UPDATE admin_users SET password_hash = $1, salt = $2, token_version = token_version + 1, updated_at = now() WHERE id = $3 RETURNING token_version",
    [hash, salt, row.id],
  );
  const token = signToken({
    sub: row.id,
    email: row.email,
    role: "admin",
    sv: Number(updated?.token_version) || 0,
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  });
  return c.json({ ok: true, token });
});

// Settings (liste blanche de clés publiques)
const SETTING_KEYS = new Set([
  "site_name",
  "phone",
  "whatsapp",
  "email",
  "location",
  "tiktok",
  "facebook",
  "instagram",
  "hero_title",
  "assistant_info",
]);

app.get("/api/settings", async (c) => {
  const rows = await query<{ key: string; value: string }>("SELECT key, value FROM site_settings");
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return c.json(out);
});

app.put("/api/settings", authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  for (const [k, v] of Object.entries(body || {})) {
    if (!SETTING_KEYS.has(k) || typeof v !== "string") continue;
    await query(
      `INSERT INTO site_settings (key, value, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [k, v],
    );
  }
  await audit(c.get("user")?.email || null, "Paramètres du site modifiés", "settings");
  return c.json({ ok: true });
});

// FAQ publiques (utilisées par l'assistant)
app.get("/api/faqs", async (c) => {
  const rows = await query("SELECT id, question, answer FROM assistant_faq WHERE published = TRUE ORDER BY sort_order ASC, id ASC");
  return c.json(rows);
});

// FAQ — administration
app.get("/api/faqs/all", authMiddleware, async (c) => {
  const rows = await query("SELECT * FROM assistant_faq ORDER BY sort_order ASC, id ASC");
  return c.json(rows);
});

app.post("/api/faqs", authMiddleware, async (c) => {
  const body = await c.req.json();
  const question = String(body.question || "").trim();
  const answer = String(body.answer || "").trim();
  if (!question || !answer) return c.json({ error: "Question et réponse obligatoires." }, 400);
  const row = await queryOne(
    "INSERT INTO assistant_faq (question, answer, sort_order, published) VALUES ($1, $2, $3, $4) RETURNING *",
    [question, answer, body.sort_order != null ? Number(body.sort_order) || 0 : 0, !(body.published === false || body.published === 0)],
  );
  return c.json(row, 201);
});

app.put("/api/faqs/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const existing = await queryOne("SELECT * FROM assistant_faq WHERE id = $1", [id]);
  if (!existing) return c.json({ error: "Not found" }, 404);
  const body = await c.req.json();
  const question = String(body.question ?? existing.question).trim();
  const answer = String(body.answer ?? existing.answer).trim();
  if (!question || !answer) return c.json({ error: "Question et réponse obligatoires." }, 400);
  const row = await queryOne(
    `UPDATE assistant_faq SET question = $1, answer = $2, sort_order = $3, published = $4, updated_at = now()
     WHERE id = $5 RETURNING *`,
    [
      question,
      answer,
      body.sort_order != null ? Number(body.sort_order) || 0 : existing.sort_order,
      body.published != null ? Boolean(body.published) : existing.published,
      id,
    ],
  );
  return c.json(row);
});

app.delete("/api/faqs/:id", authMiddleware, async (c) => {
  await query("DELETE FROM assistant_faq WHERE id = $1", [Number(c.req.param("id"))]);
  return c.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Demandes / prospects (administration uniquement)                    */
/* ------------------------------------------------------------------ */

app.get("/api/assistant/leads", authMiddleware, async (c) => {
  const rows = await query("SELECT * FROM assistant_leads ORDER BY created_at DESC, id DESC LIMIT 300");
  return c.json(rows);
});

app.put("/api/assistant/leads/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const existing = await queryOne("SELECT * FROM assistant_leads WHERE id = $1", [id]);
  if (!existing) return c.json({ error: "Not found" }, 404);
  const body = await c.req.json().catch(() => ({}));
  const status = body.status !== undefined ? (body.status === "handled" ? "handled" : "new") : existing.status;
  const source = ["site", "assistant", "whatsapp"].includes(body.source) ? body.source : existing.source;
  let budget = existing.budget_xaf;
  if (body.budget_xaf !== undefined) {
    if (body.budget_xaf === null || body.budget_xaf === "") budget = null;
    else {
      const n = Number(body.budget_xaf);
      if (!Number.isFinite(n) || n < 0) return c.json({ error: "Budget invalide." }, 400);
      budget = Math.round(n);
    }
  }
  const txt = (v: unknown, cur: unknown) => (v === undefined ? cur : v === null || String(v).trim() === "" ? null : String(v).trim());
  const row = await queryOne(
    `UPDATE assistant_leads SET status = $1, internal_notes = $2, prospect_name = $3, prospect_phone = $4,
       budget_xaf = $5, vehicle_interested = $6, source = $7, updated_at = now()
     WHERE id = $8 RETURNING *`,
    [
      status,
      txt(body.internal_notes, existing.internal_notes),
      txt(body.prospect_name, existing.prospect_name),
      txt(body.prospect_phone, existing.prospect_phone),
      budget,
      txt(body.vehicle_interested, existing.vehicle_interested),
      source,
      id,
    ],
  );
  return c.json(row);
});

app.delete("/api/assistant/leads/:id", authMiddleware, async (c) => {
  await query("DELETE FROM assistant_leads WHERE id = $1", [Number(c.req.param("id"))]);
  return c.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Véhicules                                                           */
/* ------------------------------------------------------------------ */

app.get("/api/vehicles", async (c) => {
  const user = await userFromRequest(c);
  const isAdmin = !!user;
  const all = c.req.query("all") === "1";
  const num = (k: string) => {
    const v = c.req.query(k);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  const vehicles = await listVehicles({
    includeAll: all && isAdmin,
    filters: {
      category: c.req.query("category"),
      q: c.req.query("q"),
      minPrice: num("minPrice"),
      maxPrice: num("maxPrice"),
      minYear: num("minYear"),
      maxMileage: num("maxMileage"),
      transmission: c.req.query("transmission"),
      fuel: c.req.query("fuel"),
      negotiable: c.req.query("negotiable"),
      status: c.req.query("status"),
      sort: c.req.query("sort"),
    },
    limit: num("limit"),
  });
  return c.json(vehicles);
});

app.get("/api/vehicles/:slug", async (c) => {
  const key = c.req.param("slug");
  const user = await userFromRequest(c);
  const v = await getVehicle(key, { includeUnpublished: !!user });
  if (!v) return c.json({ error: "Not found" }, 404);
  if (v.status === "published") {
    await query("UPDATE vehicles SET views = views + 1 WHERE id = $1", [v.id]);
    v.views += 1;
  }
  return c.json(v);
});

app.post("/api/vehicles", authMiddleware, async (c) => {
  const body = await c.req.json();
  const v = await createVehicle(body, c.get("user")?.email || null);
  await audit(c.get("user")?.email || null, "Création véhicule", "vehicle", v?.id ?? null, { name: `${v?.brand} ${v?.model}` });
  return c.json(v, 201);
});

app.put("/api/vehicles/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json();
  const v = await updateVehicle(id, body, c.get("user")?.email || null);
  await audit(c.get("user")?.email || null, "Modification véhicule", "vehicle", id, { name: `${v?.brand} ${v?.model}` });
  return c.json(v);
});

app.delete("/api/vehicles/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const existing = await queryOne<{ brand: string; model: string }>("SELECT brand, model FROM vehicles WHERE id = $1", [id]);
  await deleteVehicle(id);
  await audit(c.get("user")?.email || null, "Suppression véhicule", "vehicle", id, {
    name: existing ? `${existing.brand} ${existing.model}` : undefined,
  });
  return c.json({ ok: true });
});

app.get("/api/vehicles/:id/price-history", authMiddleware, async (c) => {
  const rows = await getPriceHistory(Number(c.req.param("id")));
  return c.json(rows);
});

/* ------------------------------------------------------------------ */
/* Photos (Supabase Storage, ou stockage local en dev)                 */
/* ------------------------------------------------------------------ */

app.post("/api/vehicles/:id/images", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.parseBody({ all: true });
  const raw = body.file ?? body.files;
  const files = (Array.isArray(raw) ? raw : [raw]).filter((f): f is File => f instanceof File);
  if (!files.length) return c.json({ error: "Aucun fichier reçu." }, 400);
  if (files.some((f) => f.size > MAX_IMAGE_BYTES)) return c.json({ error: "Image trop lourde (5 Mo maximum)." }, 400);
  const images = await addVehicleImages(id, files, {
    category: typeof body.category === "string" ? body.category : undefined,
    caption: typeof body.caption === "string" ? body.caption : undefined,
    alt_text: typeof body.alt_text === "string" ? body.alt_text : undefined,
  });
  await audit(c.get("user")?.email || null, "Ajout de photos", "vehicle", id, { count: files.length });
  return c.json({ images }, 201);
});

app.put("/api/vehicles/:id/images/reorder", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => ({}));
  await reorderVehicleImages(id, body.items || []);
  await audit(c.get("user")?.email || null, "Réorganisation des photos", "vehicle", id);
  return c.json({ ok: true });
});

app.put("/api/vehicles/:id/images/:imageId", authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const id = Number(c.req.param("id"));
  const imageId = Number(c.req.param("imageId"));
  const img = await updateVehicleImage(id, imageId, body);
  if (body?.is_primary) {
    await audit(c.get("user")?.email || null, "Photo principale modifiée", "vehicle", id);
  }
  return c.json(img);
});

app.post("/api/vehicles/:id/images/:imageId/replace", authMiddleware, async (c) => {
  const body = await c.req.parseBody();
  const file = body.file;
  if (!(file instanceof File)) return c.json({ error: "Aucun fichier reçu." }, 400);
  const id = Number(c.req.param("id"));
  const img = await replaceVehicleImage(id, Number(c.req.param("imageId")), file);
  await audit(c.get("user")?.email || null, "Photo remplacée", "vehicle", id);
  return c.json(img);
});

app.delete("/api/vehicles/:id/images/:imageId", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  await deleteVehicleImage(id, Number(c.req.param("imageId")));
  await audit(c.get("user")?.email || null, "Photo supprimée", "vehicle", id);
  return c.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Statistiques et utilisateurs admin                                  */
/* ------------------------------------------------------------------ */

app.get("/api/stats", authMiddleware, async (c) => {
  const counts = await queryOne(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'published')::int AS published,
            COUNT(*) FILTER (WHERE status = 'reserved')::int AS reserved,
            COUNT(*) FILTER (WHERE status = 'sold')::int AS sold,
            COUNT(*) FILTER (WHERE status = 'draft')::int AS drafts,
            COALESCE(SUM(views), 0)::int AS views
     FROM vehicles`,
  );
  const top = await query("SELECT id, brand, model, views FROM vehicles ORDER BY views DESC LIMIT 5");
  const leads = await queryOne(
    "SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'new')::int AS new FROM assistant_leads",
  );
  const recentVehicles = await query(
    `SELECT v.id, v.brand, v.model, v.year, v.status, v.price_xaf, v.created_at,
            (SELECT i.storage_path FROM vehicle_images i WHERE i.vehicle_id = v.id
              ORDER BY i.is_primary DESC, i.sort_order ASC, i.id ASC LIMIT 1) AS cover
     FROM vehicles v ORDER BY v.created_at DESC, v.id DESC LIMIT 5`,
  );
  const recentLeads = await query(
    "SELECT id, message, status, vehicle_name, created_at FROM assistant_leads ORDER BY created_at DESC, id DESC LIMIT 5",
  );
  const activity = await query(
    "SELECT id, admin_email, action, entity_type, entity_id, details, created_at FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT 10",
  );
  const byCategory = await query(
    "SELECT category, COUNT(*)::int AS count FROM vehicles GROUP BY category ORDER BY count DESC, category ASC",
  );
  return c.json({
    total: counts?.total ?? 0,
    published: counts?.published ?? 0,
    available: counts?.published ?? 0,
    reserved: counts?.reserved ?? 0,
    sold: counts?.sold ?? 0,
    drafts: counts?.drafts ?? 0,
    views: counts?.views ?? 0,
    top,
    leadsTotal: leads?.total ?? 0,
    leadsNew: leads?.new ?? 0,
    recentVehicles: recentVehicles.map((v: any) => ({
      id: v.id,
      brand: v.brand,
      model: v.model,
      year: v.year,
      status: v.status,
      price: v.price_xaf,
      created_at: v.created_at,
      cover: v.cover ? publicUrl(v.cover) : null,
    })),
    recentLeads,
    activity: activity.map((a: any) => ({
      id: a.id,
      admin_email: a.admin_email,
      action: a.action,
      entity_type: a.entity_type,
      entity_id: a.entity_id,
      details: a.details,
      created_at: a.created_at,
    })),
    byCategory,
  });
});

app.get("/api/users", authMiddleware, async (c) => {
  const users = await query("SELECT id, email, role, created_at FROM admin_users ORDER BY id ASC");
  return c.json(users);
});

app.post("/api/users", authMiddleware, async (c) => {
  const { email, password } = await c.req.json().catch(() => ({ email: "", password: "" }));
  const mail = String(email || "").trim().toLowerCase();
  const pwd = String(password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return c.json({ error: "Email invalide." }, 400);
  if (pwd.length < 12) return c.json({ error: "Mot de passe trop court (12 caractères minimum)." }, 400);
  const exists = await queryOne("SELECT 1 FROM admin_users WHERE lower(email) = lower($1)", [mail]);
  if (exists) return c.json({ error: "Cet email existe déjà." }, 409);
  const salt = crypto.randomUUID();
  const hash = await hashPassword(pwd, salt);
  const row = await queryOne(
    "INSERT INTO admin_users (email, password_hash, salt, role) VALUES ($1, $2, $3, 'admin') RETURNING id, email, role",
    [mail, hash, salt],
  );
  return c.json(row, 201);
});

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

const port = Number(process.env.PORT) || 3001;

await migrate();
await seedFirstAdmin();
console.log(`[db] PostgreSQL connecté — stockage photos : ${storageMode()}${storageMode() === "supabase" ? ` (bucket ${storageBucket()})` : " (dossier local server/uploads, développement uniquement)"}`);

const hostname = process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
Bun.serve({ port, hostname, fetch: app.fetch });
console.log(`Auto Brazza API running on http://${hostname}:${port}`);
