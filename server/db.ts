import { Database } from "bun:sqlite";
import { mkdirSync } from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "server", "autobrazza.db");
mkdirSync(path.join(process.cwd(), "server"), { recursive: true });

export const db = new Database(DB_PATH, { create: true });

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    price INTEGER NOT NULL,
    category TEXT NOT NULL,
    mileage INTEGER,
    engine TEXT,
    transmission TEXT,
    condition TEXT,
    location TEXT NOT NULL DEFAULT 'Brazzaville',
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    sort_order INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    added_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS vehicle_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_primary INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS faqs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS assistant_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    vehicle_id INTEGER,
    vehicle_name TEXT,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Seed default settings
const defaultSettings: Record<string, string> = {
  site_name: "Auto Brazza",
  phone: "+242 06 781 14 62",
  whatsapp: "242067811462",
  email: "",
  location: "Brazzaville | Pointe-Noire",
  tiktok: "https://www.tiktok.com/@auto_brazza",
  facebook: "",
  instagram: "",
  hero_title: "La route vers votre prochaine voiture.",
  assistant_info: "",
};
const insertSetting = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
for (const [k, v] of Object.entries(defaultSettings)) insertSetting.run(k, v);

// Seed a few neutral, factual FAQs if the table is empty (editable in the admin).
const faqCount = db.query("SELECT COUNT(*) as c FROM faqs").get() as { c: number };
if (faqCount.c === 0) {
  const seedFaq = db.prepare("INSERT INTO faqs (question, answer, sort_order, published) VALUES (?, ?, ?, 1)");
  seedFaq.run(
    "Comment contacter Auto Brazza ?",
    "Vous pouvez nous écrire sur WhatsApp ou nous appeler au +242 06 781 14 62. Le bouton WhatsApp présent sur chaque annonce prépare un message avec la référence du véhicule.",
    1,
  );
  seedFaq.run(
    "Les véhicules présentés sont-ils disponibles ?",
    "Seuls les véhicules dont le statut est « Disponible » sont publiés dans le catalogue. Un véhicule vendu ou réservé n'est plus proposé.",
    2,
  );
  seedFaq.run(
    "Puis-je demander plus de photos ou de détails ?",
    "Chaque annonce montre les photos réelles du véhicule. Pour demander des détails supplémentaires, contactez-nous sur WhatsApp en indiquant la référence du véhicule.",
    3,
  );
}

// Seed admin user if none
const count = db.query("SELECT COUNT(*) as c FROM users").get() as { c: number };
if (count.c === 0) {
  const salt = crypto.randomUUID();
  const hash = await hashPassword("admin123", salt);
  db.prepare("INSERT INTO users (email, password_hash, salt, role) VALUES (?, ?, ?, ?)").run(
    "admin@autobrazza.com",
    hash,
    salt,
    "admin"
  );
  console.log("Seeded admin user: admin@autobrazza.com / admin123");
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return Buffer.from(bits).toString("hex");
}

export { hashPassword };