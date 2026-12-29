import { Hono } from "hono";
import { cors } from "hono/cors";
import { readFileSync } from "fs";
import { Database } from "bun:sqlite";
import { db } from "./db";
import { verifyPassword, signToken, verifyToken, authMiddleware } from "./auth";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "fs";
import crypto from "crypto";
import path from "path";
import { handleAssistantChat, aiConfigured } from "./assistant";

const UPLOADS_DIR = path.join(process.cwd(), "server", "uploads");
mkdirSync(UPLOADS_DIR, { recursive: true });

const app = new Hono();

app.use("*", cors({ origin: ["http://127.0.0.1:5173", "http://localhost:5173"], credentials: true }));

// Static uploads
app.get("/uploads/:filename", (c) => {
  const filename = c.req.param("filename");
  const filePath = path.join(UPLOADS_DIR, filename);
  if (!existsSync(filePath)) return c.text("Not found", 404);
  const buf = readFileSync(filePath);
  const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return c.body(buf, 200, { "Content-Type": mime });
});

// Health
app.get("/api/health", (c) => c.json({ ok: true }));

// Assistant commercial IA (lecture seule sur le catalogue, limite de debit par IP)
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
  const { email, password } = await c.req.json();
  const user = db.query("SELECT * FROM users WHERE email = ?").get(email) as any;
  if (!user) return c.json({ error: "Invalid credentials" }, 401);
  const ok = await verifyPassword(password, user.salt, user.password_hash);
  if (!ok) return c.json({ error: "Invalid credentials" }, 401);
  const token = signToken({ sub: user.id, email: user.email, role: user.role, exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600 });
  return c.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

app.get("/api/auth/me", authMiddleware, (c) => {
  return c.json({ user: c.get("user") });
});

// Settings
app.get("/api/settings", (c) => {
  const rows = db.query("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return c.json(out);
});

app.put("/api/settings", authMiddleware, async (c) => {
  const body = await c.req.json();
  const stmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  for (const [k, v] of Object.entries(body)) {
    if (typeof v === "string") stmt.run(k, v);
  }
  return c.json({ ok: true });
});

// FAQ publiques (utilisées par l'assistant)
app.get("/api/faqs", (c) => {
  const rows = db.query("SELECT id, question, answer FROM faqs WHERE published = 1 ORDER BY sort_order ASC, id ASC").all();
  return c.json(rows);
});

// FAQ — administration
app.get("/api/faqs/all", authMiddleware, (c) => {
  const rows = db.query("SELECT * FROM faqs ORDER BY sort_order ASC, id ASC").all();
  return c.json(rows);
});

app.post("/api/faqs", authMiddleware, async (c) => {
  const body = await c.req.json();
  const question = String(body.question || "").trim();
  const answer = String(body.answer || "").trim();
  if (!question || !answer) return c.json({ error: "Question et réponse obligatoires." }, 400);
  const info = db
    .prepare("INSERT INTO faqs (question, answer, sort_order, published) VALUES (?, ?, ?, ?)")
    .run(question, answer, body.sort_order != null ? Number(body.sort_order) : 0, body.published === false || body.published === 0 ? 0 : 1);
  const row = db.query("SELECT * FROM faqs WHERE id = ?").get(info.lastInsertRowid);
  return c.json(row, 201);
});

app.put("/api/faqs/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const existing = db.query("SELECT * FROM faqs WHERE id = ?").get(id) as any;
  if (!existing) return c.json({ error: "Not found" }, 404);
  const body = await c.req.json();
  const question = String(body.question ?? existing.question).trim();
  const answer = String(body.answer ?? existing.answer).trim();
  if (!question || !answer) return c.json({ error: "Question et réponse obligatoires." }, 400);
  db.prepare("UPDATE faqs SET question = ?, answer = ?, sort_order = ?, published = ? WHERE id = ?").run(
    question,
    answer,
    body.sort_order != null ? Number(body.sort_order) : existing.sort_order,
    body.published != null ? (body.published ? 1 : 0) : existing.published,
    id,
  );
  return c.json(db.query("SELECT * FROM faqs WHERE id = ?").get(id));
});

app.delete("/api/faqs/:id", authMiddleware, (c) => {
  const id = Number(c.req.param("id"));
  db.prepare("DELETE FROM faqs WHERE id = ?").run(id);
  return c.json({ ok: true });
});

// Demandes reçues depuis l'assistant — administration
app.get("/api/assistant/leads", authMiddleware, (c) => {
  const rows = db.query("SELECT * FROM assistant_leads ORDER BY created_at DESC, id DESC LIMIT 200").all();
  return c.json(rows);
});

app.put("/api/assistant/leads/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => ({}));
  const status = body.status === "handled" ? "handled" : "new";
  db.prepare("UPDATE assistant_leads SET status = ? WHERE id = ?").run(status, id);
  return c.json(db.query("SELECT * FROM assistant_leads WHERE id = ?").get(id));
});

app.delete("/api/assistant/leads/:id", authMiddleware, (c) => {
  const id = Number(c.req.param("id"));
  db.prepare("DELETE FROM assistant_leads WHERE id = ?").run(id);
  return c.json({ ok: true });
});

// Vehicles list
app.get("/api/vehicles", (c) => {
  const all = c.req.query("all") === "1";
  const authHeader = c.req.header("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const user = verifyToken(token);
  const isAdmin = !!user;

  const category = c.req.query("category");
  const q = c.req.query("q");
  const minPrice = c.req.query("minPrice");
  const maxPrice = c.req.query("maxPrice");
  const minYear = c.req.query("minYear");
  const status = c.req.query("status");

  let sql = "SELECT * FROM vehicles";
  const where: string[] = [];
  const params: any[] = [];

  if (!(all && isAdmin)) {
    if (status) { where.push("status = ?"); params.push(status); }
    else { where.push("status = 'published'"); }
  } else if (status) {
    where.push("status = ?"); params.push(status);
  }

  if (category) { where.push("category = ?"); params.push(category); }
  if (q) { where.push("(brand LIKE ? OR model LIKE ?)"); params.push(`%${q}%`, `%${q}%`); }
  if (minPrice) { where.push("price >= ?"); params.push(Number(minPrice)); }
  if (maxPrice) { where.push("price <= ?"); params.push(Number(maxPrice)); }
  if (minYear) { where.push("year >= ?"); params.push(Number(minYear)); }

  if (where.length) sql += " WHERE " + where.join(" AND ");
  const sort = c.req.query("sort") || "recent";
  if (sort === "price-asc") sql += " ORDER BY price ASC";
  else if (sort === "price-desc") sql += " ORDER BY price DESC";
  else sql += " ORDER BY sort_order ASC, added_at DESC";

  const vehicles = db.query(sql).all(...params) as any[];
  // attach images
  const imgStmt = db.prepare("SELECT * FROM vehicle_images WHERE vehicle_id = ? ORDER BY sort_order ASC, id ASC");
  const out = vehicles.map((v) => {
    const images = imgStmt.all(v.id) as any[];
    return { ...v, images, photos: images.map((i) => i.url), available: v.status !== "sold" };
  });
  return c.json(out);
});

app.get("/api/vehicles/:slug", (c) => {
  const slug = c.req.param("slug");
  const v = db.query("SELECT * FROM vehicles WHERE slug = ?").get(slug) as any;
  if (!v) return c.json({ error: "Not found" }, 404);
  const images = db.query("SELECT * FROM vehicle_images WHERE vehicle_id = ? ORDER BY sort_order ASC, id ASC").all(v.id) as any[];
  // increment views
  db.prepare("UPDATE vehicles SET views = views + 1 WHERE id = ?").run(v.id);
  return c.json({ ...v, images, photos: images.map((i: any) => i.url), available: v.status !== "sold" });
});

// Create vehicle
app.post("/api/vehicles", authMiddleware, async (c) => {
  const body = await c.req.json();
  const slug = body.slug || `${body.brand}-${body.model}-${body.year}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const stmt = db.prepare(`INSERT INTO vehicles (slug, brand, model, year, price, category, mileage, engine, transmission, condition, location, description, status, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const info = stmt.run(
    slug,
    body.brand,
    body.model,
    Number(body.year),
    Number(body.price),
    body.category,
    body.mileage != null ? Number(body.mileage) : null,
    body.engine || null,
    body.transmission || null,
    body.condition || null,
    body.location || "Brazzaville",
    body.description || "",
    body.status || "draft",
    body.sort_order != null ? Number(body.sort_order) : 0
  );
  const v = db.query("SELECT * FROM vehicles WHERE id = ?").get(info.lastInsertRowid) as any;
  return c.json(v, 201);
});

app.put("/api/vehicles/:id", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json();
  const existing = db.query("SELECT * FROM vehicles WHERE id = ?").get(id) as any;
  if (!existing) return c.json({ error: "Not found" }, 404);
  const slug = body.slug || existing.slug;
  db.prepare(`UPDATE vehicles SET slug=?, brand=?, model=?, year=?, price=?, category=?, mileage=?, engine=?, transmission=?, condition=?, location=?, description=?, status=?, sort_order=?, updated_at=datetime('now') WHERE id=?`)
    .run(
      slug,
      body.brand ?? existing.brand,
      body.model ?? existing.model,
      body.year != null ? Number(body.year) : existing.year,
      body.price != null ? Number(body.price) : existing.price,
      body.category ?? existing.category,
      body.mileage != null ? Number(body.mileage) : existing.mileage,
      body.engine !== undefined ? body.engine : existing.engine,
      body.transmission !== undefined ? body.transmission : existing.transmission,
      body.condition !== undefined ? body.condition : existing.condition,
      body.location ?? existing.location,
      body.description !== undefined ? body.description : existing.description,
      body.status ?? existing.status,
      body.sort_order != null ? Number(body.sort_order) : existing.sort_order,
      id
    );
  const v = db.query("SELECT * FROM vehicles WHERE id = ?").get(id) as any;
  return c.json(v);
});

app.delete("/api/vehicles/:id", authMiddleware, (c) => {
  const id = Number(c.req.param("id"));
  // delete images files
  const imgs = db.query("SELECT url FROM vehicle_images WHERE vehicle_id = ?").all(id) as any[];
  for (const img of imgs) {
    const filePath = path.join(process.cwd(), "server", img.url.replace(/^\//, ""));
    if (existsSync(filePath)) try { unlinkSync(filePath); } catch {}
  }
  db.prepare("DELETE FROM vehicles WHERE id = ?").run(id);
  return c.json({ ok: true });
});

// Image upload
app.post("/api/vehicles/:id/images", authMiddleware, async (c) => {
  const id = Number(c.req.param("id"));
  const v = db.query("SELECT * FROM vehicles WHERE id = ?").get(id) as any;
  if (!v) return c.json({ error: "Not found" }, 404);
  const body = await c.req.parseBody();
  const files = Array.isArray(body.file) ? body.file : [body.file];
  const uploaded: string[] = [];
  for (const f of files) {
    if (!(f instanceof File)) continue;
    const ext = (f.name.split(".").pop() || "jpg").toLowerCase();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const buf = await f.arrayBuffer();
    writeFileSync(path.join(UPLOADS_DIR, filename), Buffer.from(buf));
    const url = `/uploads/${filename}`;
    const isPrimary = uploaded.length === 0 && (db.query("SELECT COUNT(*) as c FROM vehicle_images WHERE vehicle_id = ?").get(id) as any).c === 0 ? 1 : 0;
    db.prepare("INSERT INTO vehicle_images (vehicle_id, url, sort_order, is_primary) VALUES (?, ?, ?, ?)").run(id, url, 0, isPrimary);
    uploaded.push(url);
  }
  return c.json({ uploaded });
});

app.delete("/api/vehicles/:id/images/:imageId", authMiddleware, (c) => {
  const imageId = Number(c.req.param("imageId"));
  const img = db.query("SELECT * FROM vehicle_images WHERE id = ?").get(imageId) as any;
  if (!img) return c.json({ error: "Not found" }, 404);
  const filePath = path.join(process.cwd(), "server", img.url.replace(/^\//, ""));
  if (existsSync(filePath)) try { unlinkSync(filePath); } catch {}
  db.prepare("DELETE FROM vehicle_images WHERE id = ?").run(imageId);
  return c.json({ ok: true });
});

app.put("/api/vehicles/:id/images/reorder", authMiddleware, async (c) => {
  const body = await c.req.json();
  const items: { id: number; sort_order: number; is_primary?: boolean }[] = body.items || [];
  for (const it of items) {
    db.prepare("UPDATE vehicle_images SET sort_order = ?, is_primary = ? WHERE id = ?").run(it.sort_order, it.is_primary ? 1 : 0, it.id);
  }
  return c.json({ ok: true });
});

// Stats
app.get("/api/stats", authMiddleware, (c) => {
  const total = (db.query("SELECT COUNT(*) as c FROM vehicles").get() as any).c;
  const published = (db.query("SELECT COUNT(*) as c FROM vehicles WHERE status='published'").get() as any).c;
  const sold = (db.query("SELECT COUNT(*) as c FROM vehicles WHERE status='sold'").get() as any).c;
  const drafts = (db.query("SELECT COUNT(*) as c FROM vehicles WHERE status='draft'").get() as any).c;
  const views = (db.query("SELECT COALESCE(SUM(views),0) as v FROM vehicles").get() as any).v;
  const top = db.query("SELECT id, brand, model, views FROM vehicles ORDER BY views DESC LIMIT 5").all();
  const leadsTotal = (db.query("SELECT COUNT(*) as c FROM assistant_leads").get() as any).c;
  const leadsNew = (db.query("SELECT COUNT(*) as c FROM assistant_leads WHERE status = 'new'").get() as any).c;
  return c.json({ total, published, sold, drafts, views, top, leadsTotal, leadsNew });
});

// Users management (admin)
app.get("/api/users", authMiddleware, (c) => {
  const users = db.query("SELECT id, email, role, created_at FROM users").all();
  return c.json(users);
});

app.post("/api/users", authMiddleware, async (c) => {
  const { email, password, role } = await c.req.json();
  const salt = crypto.randomUUID();
  const { hashPassword } = await import("./db");
  const hash = await hashPassword(password, salt);
  try {
    const info = db.prepare("INSERT INTO users (email, password_hash, salt, role) VALUES (?, ?, ?, ?)").run(email, hash, salt, role || "admin");
    return c.json({ id: info.lastInsertRowid, email, role: role || "admin" }, 201);
  } catch (e: any) {
    return c.json({ error: e.message }, 400);
  }
});

const port = Number(process.env.PORT) || 3001;
Bun.serve({ port, fetch: app.fetch });
console.log(`Auto Brazza API running on http://127.0.0.1:${port}`);