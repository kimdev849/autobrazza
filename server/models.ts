import { pool, query, queryOne, withTransaction } from "./db";
import { putObject, removeObject, publicUrl, validateImage, ALLOWED_IMAGE_TYPES } from "./storage";
import crypto from "crypto";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const VEHICLE_STATUSES = ["draft", "published", "reserved", "sold"] as const;
export const IMAGE_CATEGORIES = ["exterior", "interior", "engine", "other"] as const;

export function transmissionCode(input: unknown): "automatic" | "manual" | null {
  if (input == null || input === "") return null;
  const v = String(input).trim().toLowerCase();
  if (["automatic", "automatique", "auto", "bva"].includes(v)) return "automatic";
  if (["manual", "manuelle", "manuelle ", "bvm"].includes(v)) return "manual";
  throw new HttpError(400, "Transmission invalide : utilisez « automatic » ou « manual ».");
}

export function transmissionLabel(code: string | null): string | null {
  if (code === "automatic") return "Automatique";
  if (code === "manual") return "Manuelle";
  return null;
}

function nullableText(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function nullableInt(v: unknown, field: string, { min = 0, max = 100_000_000 } = {}): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${field} invalide.`);
  return n;
}

function nullableDate(v: unknown): string | null {
  const s = nullableText(v);
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) {
    throw new HttpError(400, "Date de disponibilité invalide (format AAAA-MM-JJ).");
  }
  return s;
}

function toBool(v: unknown, fallback: boolean): boolean {
  if (v == null) return fallback;
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true") return true;
  if (v === 0 || v === "0" || v === "false") return false;
  return Boolean(v);
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "vehicule";
}

export type ImageRow = {
  id: number;
  vehicle_id: number;
  storage_path: string;
  category: string;
  caption: string | null;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
};

export function serializeImage(img: ImageRow) {
  return {
    id: img.id,
    url: publicUrl(img.storage_path),
    storage_path: img.storage_path,
    category: img.category,
    caption: img.caption,
    alt_text: img.alt_text,
    sort_order: img.sort_order,
    is_primary: img.is_primary ? 1 : 0,
  };
}

export function serializeVehicle(v: any, images: ImageRow[], features: any[]) {
  const ordered = [...images].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order || a.id - b.id,
  );
  return {
    id: v.id,
    reference: v.reference,
    slug: v.slug,
    brand: v.brand,
    model: v.model,
    version: v.version,
    year: v.year,
    price: v.price_xaf,
    price_xaf: v.price_xaf,
    negotiable: !!v.negotiable,
    category: v.category,
    color: v.color,
    origin: v.origin,
    mileage: v.mileage,
    engine: v.engine,
    transmission_code: v.transmission,
    transmission: transmissionLabel(v.transmission),
    fuel: v.fuel,
    displacement_cc: v.displacement_cc,
    power_hp: v.power_hp,
    doors: v.doors,
    seats: v.seats,
    drivetrain: v.drivetrain,
    condition: v.condition,
    engine_condition: v.engine_condition,
    body_condition: v.body_condition,
    maintenance_history: v.maintenance_history,
    documents: v.documents,
    available_from: v.available_from
      ? v.available_from instanceof Date
        ? v.available_from.toISOString().slice(0, 10)
        : String(v.available_from).slice(0, 10)
      : null,
    location: v.location,
    description: v.description,
    status: v.status,
    sort_order: v.sort_order,
    views: v.views,
    added_at: v.created_at,
    created_at: v.created_at,
    updated_at: v.updated_at,
    images: ordered.map(serializeImage),
    photos: ordered.map((i) => publicUrl(i.storage_path)),
    features: features.map((f) => ({ id: f.id, kind: f.kind, label: f.label, sort_order: f.sort_order })),
    available: v.status !== "sold",
  };
}

async function loadImagesFor(ids: number[]): Promise<Map<number, ImageRow[]>> {
  const map = new Map<number, ImageRow[]>();
  if (!ids.length) return map;
  const rows = await query<ImageRow>(
    "SELECT * FROM vehicle_images WHERE vehicle_id = ANY($1::bigint[]) ORDER BY is_primary DESC, sort_order ASC, id ASC",
    [ids],
  );
  for (const r of rows) {
    if (!map.has(r.vehicle_id)) map.set(r.vehicle_id, []);
    map.get(r.vehicle_id)!.push(r);
  }
  return map;
}

async function loadFeaturesFor(ids: number[]): Promise<Map<number, any[]>> {
  const map = new Map<number, any[]>();
  if (!ids.length) return map;
  const rows = await query(
    "SELECT * FROM vehicle_features WHERE vehicle_id = ANY($1::bigint[]) ORDER BY kind ASC, sort_order ASC, id ASC",
    [ids],
  );
  for (const r of rows) {
    if (!map.has(r.vehicle_id)) map.set(r.vehicle_id, []);
    map.get(r.vehicle_id)!.push(r);
  }
  return map;
}

export async function hydrateVehicles(rows: any[]) {
  const ids = rows.map((r) => r.id);
  const [imgs, feats] = await Promise.all([loadImagesFor(ids), loadFeaturesFor(ids)]);
  return rows.map((r) => serializeVehicle(r, imgs.get(r.id) || [], feats.get(r.id) || []));
}

export type VehicleFilters = {
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxMileage?: number;
  transmission?: string;
  fuel?: string;
  status?: string;
  negotiable?: string;
  sort?: string;
};

export async function listVehicles(opts: {
  filters: VehicleFilters;
  includeAll: boolean;
  limit?: number;
}) {
  const { filters: f, includeAll } = opts;
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace("$?", `$${params.length}`));
  };

  if (!includeAll) {
    where.push("status = 'published'");
  } else if (f.status && VEHICLE_STATUSES.includes(f.status as any)) {
    add("status = $?", f.status);
  }
  if (f.category) add("lower(category) = lower($?)", f.category);
  if (f.q) {
    params.push(`%${f.q}%`, `%${f.q}%`, `%${f.q}%`, `%${f.q}%`);
    const a = params.length - 3;
    where.push(`(brand ILIKE $${a} OR model ILIKE $${a + 1} OR COALESCE(version, '') ILIKE $${a + 2} OR reference ILIKE $${a + 3})`);
  }
  if (f.minPrice != null) add("price_xaf >= $?", f.minPrice);
  if (f.maxPrice != null) add("price_xaf <= $?", f.maxPrice);
  if (f.minYear != null) add("year >= $?", f.minYear);
  if (f.maxMileage != null) add("mileage IS NOT NULL AND mileage <= $?", f.maxMileage);
  if (f.transmission) {
    const code = transmissionCode(f.transmission);
    if (code) add("transmission = $?", code);
  }
  if (f.fuel) add("lower(COALESCE(fuel, '')) = lower($?)", f.fuel);
  if (f.negotiable === "1" || f.negotiable === "true") where.push("negotiable = TRUE");

  let sql = "SELECT * FROM vehicles";
  if (where.length) sql += " WHERE " + where.join(" AND ");
  if (f.sort === "price-asc") sql += " ORDER BY price_xaf ASC, id DESC";
  else if (f.sort === "price-desc") sql += " ORDER BY price_xaf DESC, id DESC";
  else if (f.sort === "mileage-asc") sql += " ORDER BY mileage ASC NULLS LAST, id DESC";
  else if (f.sort === "year-desc") sql += " ORDER BY year DESC, id DESC";
  else sql += " ORDER BY sort_order ASC, created_at DESC, id DESC";
  if (opts.limit) {
    params.push(opts.limit);
    sql += ` LIMIT $${params.length}`;
  }
  const rows = await query(sql, params);
  return hydrateVehicles(rows);
}

export async function getVehicle(idOrSlug: string | number, opts: { includeUnpublished: boolean }) {
  const isNumeric = /^\d+$/.test(String(idOrSlug));
  const row = isNumeric
    ? await queryOne("SELECT * FROM vehicles WHERE id = $1", [Number(idOrSlug)])
    : await queryOne("SELECT * FROM vehicles WHERE slug = $1", [String(idOrSlug)]);
  if (!row) return null;
  if (!opts.includeUnpublished && row.status !== "published") return null;
  const [imgs, feats] = await Promise.all([
    loadImagesFor([row.id]),
    loadFeaturesFor([row.id]),
  ]);
  return serializeVehicle(row, imgs.get(row.id) || [], feats.get(row.id) || []);
}

function parseVehicleInput(body: any, existing?: any) {
  const pick = (key: string, alias?: string) => (body[key] !== undefined ? body[key] : alias ? body[alias] : undefined);
  const brand = nullableText(pick("brand") ?? existing?.brand);
  const model = nullableText(pick("model") ?? existing?.model);
  if (!brand) throw new HttpError(400, "La marque est obligatoire.");
  if (!model) throw new HttpError(400, "Le modèle est obligatoire.");

  const yearRaw = pick("year") ?? existing?.year;
  const year = Number(yearRaw);
  if (!Number.isInteger(year) || year < 1950 || year > 2100) throw new HttpError(400, "Année invalide.");

  const priceRaw = pick("price_xaf", "price") ?? existing?.price_xaf;
  const price = Number(priceRaw);
  if (!Number.isInteger(price) || price < 0) throw new HttpError(400, "Prix invalide (entier en FCFA attendu).");

  const category = nullableText(pick("category") ?? existing?.category);
  if (!category) throw new HttpError(400, "La catégorie est obligatoire.");

  const status = String(pick("status") ?? existing?.status ?? "draft");
  if (!VEHICLE_STATUSES.includes(status as any)) throw new HttpError(400, "Statut invalide.");

  const has = (k: string, alias?: string) => body[k] !== undefined || (alias ? body[alias] !== undefined : false);
  const val = (k: string, alias?: string, cur?: unknown) => (has(k, alias) ? pick(k, alias) : cur);

  return {
    brand,
    model,
    version: has("version") ? nullableText(body.version) : existing?.version ?? null,
    year,
    category,
    color: has("color") ? nullableText(body.color) : existing?.color ?? null,
    origin: has("origin") ? nullableText(body.origin) : existing?.origin ?? null,
    price_xaf: price,
    negotiable: has("negotiable") ? toBool(body.negotiable, false) : existing?.negotiable ?? false,
    description: has("description") ? String(body.description ?? "").trim() : existing?.description ?? "",
    location: (has("location") ? nullableText(body.location) : existing?.location) || "Brazzaville",
    status,
    transmission: has("transmission", "transmission_code")
      ? transmissionCode(pick("transmission_code", "transmission"))
      : existing?.transmission ?? null,
    fuel: has("fuel") ? nullableText(body.fuel) : existing?.fuel ?? null,
    mileage: has("mileage") ? nullableInt(body.mileage, "Kilométrage") : existing?.mileage ?? null,
    displacement_cc: has("displacement_cc")
      ? nullableInt(body.displacement_cc, "Cylindrée", { min: 1, max: 20000 })
      : existing?.displacement_cc ?? null,
    power_hp: has("power_hp") ? nullableInt(body.power_hp, "Puissance", { min: 1, max: 3000 }) : existing?.power_hp ?? null,
    doors: has("doors") ? nullableInt(body.doors, "Nombre de portes", { min: 1, max: 10 }) : existing?.doors ?? null,
    seats: has("seats") ? nullableInt(body.seats, "Nombre de places", { min: 1, max: 60 }) : existing?.seats ?? null,
    drivetrain: has("drivetrain") ? nullableText(body.drivetrain) : existing?.drivetrain ?? null,
    engine: has("engine") ? nullableText(body.engine) : existing?.engine ?? null,
    condition: has("condition") ? nullableText(body.condition) : existing?.condition ?? null,
    engine_condition: has("engine_condition") ? nullableText(body.engine_condition) : existing?.engine_condition ?? null,
    body_condition: has("body_condition") ? nullableText(body.body_condition) : existing?.body_condition ?? null,
    maintenance_history: has("maintenance_history")
      ? nullableText(body.maintenance_history)
      : existing?.maintenance_history ?? null,
    documents: has("documents") ? nullableText(body.documents) : existing?.documents ?? null,
    available_from: has("available_from") ? nullableDate(body.available_from) : existing?.available_from ?? null,
    sort_order: has("sort_order") ? Number(body.sort_order) || 0 : existing?.sort_order ?? 0,
  };
}

async function replaceFeatures(client: any, vehicleId: number, features: unknown) {
  if (!Array.isArray(features)) return;
  await client.query("DELETE FROM vehicle_features WHERE vehicle_id = $1", [vehicleId]);
  let order = 0;
  for (const raw of features) {
    const label = nullableText(typeof raw === "string" ? raw : raw?.label);
    if (!label) continue;
    const kind = typeof raw === "object" && raw?.kind === "option" ? "option" : "equipment";
    await client.query(
      "INSERT INTO vehicle_features (vehicle_id, kind, label, sort_order) VALUES ($1, $2, $3, $4)",
      [vehicleId, kind, label, order++],
    );
  }
}

export async function createVehicle(body: any, userEmail: string | null) {
  const data = parseVehicleInput(body);
  const id = await withTransaction(async (client) => {
    const seq = await client.query("SELECT nextval(pg_get_serial_sequence('vehicles', 'id')) AS id");
    const newId = Number(seq.rows[0].id);
    let reference = nullableText(body.reference);
    if (reference) {
      const dup = await client.query("SELECT 1 FROM vehicles WHERE reference = $1", [reference]);
      if (dup.rowCount) throw new HttpError(409, "Cette référence existe déjà.");
    } else {
      reference = `AB-${data.year}-${String(newId).padStart(4, "0")}`;
    }
    let slug = slugify(nullableText(body.slug) || `${data.brand}-${data.model}-${data.year}`);
    const slugDup = await client.query("SELECT 1 FROM vehicles WHERE slug = $1", [slug]);
    if (slugDup.rowCount) slug = `${slug}-${newId}`;

    const cols = [
      "id", "reference", "slug", "brand", "model", "version", "year", "category", "color", "origin",
      "price_xaf", "negotiable", "description", "location", "status", "transmission", "fuel", "mileage",
      "displacement_cc", "power_hp", "doors", "seats", "drivetrain", "engine", "condition",
      "engine_condition", "body_condition", "maintenance_history", "documents", "available_from", "sort_order",
    ];
    const vals = [
      newId, reference, slug, data.brand, data.model, data.version, data.year, data.category, data.color, data.origin,
      data.price_xaf, data.negotiable, data.description, data.location, data.status, data.transmission, data.fuel, data.mileage,
      data.displacement_cc, data.power_hp, data.doors, data.seats, data.drivetrain, data.engine, data.condition,
      data.engine_condition, data.body_condition, data.maintenance_history, data.documents, data.available_from, data.sort_order,
    ];
    const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
    await client.query(`INSERT INTO vehicles (${cols.join(", ")}) VALUES (${placeholders})`, vals);
    await client.query(
      "INSERT INTO vehicle_price_history (vehicle_id, old_price_xaf, new_price_xaf, changed_by, source, note) VALUES ($1, $2, $3, $4, 'creation', $5)",
      [newId, data.price_xaf, data.price_xaf, userEmail, "Prix initial"],
    );
    await replaceFeatures(client, newId, body.features);
    return newId;
  });
  return getVehicle(id, { includeUnpublished: true });
}

export async function updateVehicle(id: number, body: any, userEmail: string | null) {
  const existing = await queryOne("SELECT * FROM vehicles WHERE id = $1", [id]);
  if (!existing) throw new HttpError(404, "Véhicule introuvable.");
  const data = parseVehicleInput(body, existing);

  await withTransaction(async (client) => {
    let slug = existing.slug;
    if (body.slug !== undefined && nullableText(body.slug)) {
      slug = slugify(String(body.slug));
      const dup = await client.query("SELECT 1 FROM vehicles WHERE slug = $1 AND id <> $2", [slug, id]);
      if (dup.rowCount) slug = `${slug}-${id}`;
    }
    let reference = existing.reference;
    if (body.reference !== undefined && nullableText(body.reference) && nullableText(body.reference) !== existing.reference) {
      reference = nullableText(body.reference);
      const dup = await client.query("SELECT 1 FROM vehicles WHERE reference = $1 AND id <> $2", [reference, id]);
      if (dup.rowCount) throw new HttpError(409, "Cette référence existe déjà.");
    }
    await client.query(
      `UPDATE vehicles SET reference=$1, slug=$2, brand=$3, model=$4, version=$5, year=$6, category=$7, color=$8,
         origin=$9, price_xaf=$10, negotiable=$11, description=$12, location=$13, status=$14, transmission=$15,
         fuel=$16, mileage=$17, displacement_cc=$18, power_hp=$19, doors=$20, seats=$21, drivetrain=$22, engine=$23,
         condition=$24, engine_condition=$25, body_condition=$26, maintenance_history=$27, documents=$28,
         available_from=$29, sort_order=$30, updated_at=now()
       WHERE id=$31`,
      [
        reference, slug, data.brand, data.model, data.version, data.year, data.category, data.color,
        data.origin, data.price_xaf, data.negotiable, data.description, data.location, data.status, data.transmission,
        data.fuel, data.mileage, data.displacement_cc, data.power_hp, data.doors, data.seats, data.drivetrain, data.engine,
        data.condition, data.engine_condition, data.body_condition, data.maintenance_history, data.documents,
        data.available_from, data.sort_order, id,
      ],
    );
    if (Number(existing.price_xaf) !== data.price_xaf) {
      await client.query(
        "INSERT INTO vehicle_price_history (vehicle_id, old_price_xaf, new_price_xaf, changed_by, source, note) VALUES ($1, $2, $3, $4, 'admin', $5)",
        [id, existing.price_xaf, data.price_xaf, userEmail, nullableText(body.price_note)],
      );
    }
    if (body.features !== undefined) await replaceFeatures(client, id, body.features);
  });
  return getVehicle(id, { includeUnpublished: true });
}

export async function deleteVehicle(id: number) {
  const existing = await queryOne("SELECT id FROM vehicles WHERE id = $1", [id]);
  if (!existing) throw new HttpError(404, "Véhicule introuvable.");
  const imgs = await query<{ storage_path: string }>("SELECT storage_path FROM vehicle_images WHERE vehicle_id = $1", [id]);
  await query("DELETE FROM vehicles WHERE id = $1", [id]);
  for (const img of imgs) {
    await removeObject(img.storage_path).catch(() => {});
  }
}

export async function getPriceHistory(vehicleId: number) {
  return query(
    "SELECT id, vehicle_id, old_price_xaf, new_price_xaf, changed_at, changed_by, source, note FROM vehicle_price_history WHERE vehicle_id = $1 ORDER BY changed_at DESC, id DESC",
    [vehicleId],
  );
}

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

function normCategory(v: unknown): string {
  return IMAGE_CATEGORIES.includes(String(v) as any) ? String(v) : "other";
}

export async function addVehicleImages(vehicleId: number, files: File[], meta: { category?: string; caption?: string; alt_text?: string }) {
  const vehicle = await queryOne("SELECT id FROM vehicles WHERE id = $1", [vehicleId]);
  if (!vehicle) throw new HttpError(404, "Véhicule introuvable.");
  if (!files.length) throw new HttpError(400, "Aucun fichier reçu.");
  if (files.length > 15) throw new HttpError(400, "15 photos maximum par envoi.");

  for (const f of files) {
    const err = validateImage(f);
    if (err) throw new HttpError(400, `${f.name || "Fichier"} : ${err}`);
  }

  const hasPrimary = await queryOne("SELECT 1 FROM vehicle_images WHERE vehicle_id = $1 AND is_primary LIMIT 1", [vehicleId]);
  const maxOrder = await queryOne<{ m: number }>(
    "SELECT COALESCE(MAX(sort_order), -1)::int AS m FROM vehicle_images WHERE vehicle_id = $1",
    [vehicleId],
  );
  let order = (maxOrder?.m ?? -1) + 1;
  let first = !hasPrimary;
  const added: number[] = [];

  for (const f of files) {
    const ext = ALLOWED_IMAGE_TYPES[f.type];
    const storagePath = `vehicles/${vehicleId}/${crypto.randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await f.arrayBuffer());
    await putObject(storagePath, bytes, f.type);
    try {
      const row = await queryOne<ImageRow>(
        `INSERT INTO vehicle_images (vehicle_id, storage_path, category, caption, alt_text, sort_order, is_primary)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [vehicleId, storagePath, normCategory(meta.category), nullableText(meta.caption), nullableText(meta.alt_text), order++, first],
      );
      first = false;
      if (row) added.push(row.id);
    } catch (e) {
      await removeObject(storagePath).catch(() => {});
      throw e;
    }
  }
  const rows = await query<ImageRow>(
    "SELECT * FROM vehicle_images WHERE id = ANY($1::bigint[]) ORDER BY is_primary DESC, sort_order ASC, id ASC",
    [added],
  );
  return rows.map(serializeImage);
}

export async function updateVehicleImage(vehicleId: number, imageId: number, body: any) {
  return withTransaction(async (client) => {
    const cur = await client.query("SELECT * FROM vehicle_images WHERE id = $1 AND vehicle_id = $2", [imageId, vehicleId]);
    if (!cur.rowCount) throw new HttpError(404, "Photo introuvable.");
    const img = cur.rows[0];
    const makePrimary = body.is_primary != null ? toBool(body.is_primary, false) : img.is_primary;
    if (makePrimary) {
      await client.query("UPDATE vehicle_images SET is_primary = FALSE WHERE vehicle_id = $1 AND id <> $2", [vehicleId, imageId]);
    }
    const row = await client.query(
      `UPDATE vehicle_images SET category = $1, caption = $2, alt_text = $3, sort_order = $4, is_primary = $5
       WHERE id = $6 AND vehicle_id = $7 RETURNING *`,
      [
        body.category !== undefined ? normCategory(body.category) : img.category,
        body.caption !== undefined ? nullableText(body.caption) : img.caption,
        body.alt_text !== undefined ? nullableText(body.alt_text) : img.alt_text,
        body.sort_order !== undefined ? Number(body.sort_order) || 0 : img.sort_order,
        makePrimary,
        imageId,
        vehicleId,
      ],
    );
    return serializeImage(row.rows[0]);
  });
}

export async function replaceVehicleImage(vehicleId: number, imageId: number, file: File) {
  const err = validateImage(file);
  if (err) throw new HttpError(400, err);
  const img = await queryOne<ImageRow>("SELECT * FROM vehicle_images WHERE id = $1 AND vehicle_id = $2", [imageId, vehicleId]);
  if (!img) throw new HttpError(404, "Photo introuvable.");
  const ext = ALLOWED_IMAGE_TYPES[file.type];
  const storagePath = `vehicles/${vehicleId}/${crypto.randomUUID()}.${ext}`;
  await putObject(storagePath, new Uint8Array(await file.arrayBuffer()), file.type);
  try {
    const row = await queryOne<ImageRow>(
      "UPDATE vehicle_images SET storage_path = $1 WHERE id = $2 RETURNING *",
      [storagePath, imageId],
    );
    await removeObject(img.storage_path).catch(() => {});
    return serializeImage(row!);
  } catch (e) {
    await removeObject(storagePath).catch(() => {});
    throw e;
  }
}

export async function deleteVehicleImage(vehicleId: number, imageId: number) {
  const img = await queryOne<ImageRow>("SELECT * FROM vehicle_images WHERE id = $1 AND vehicle_id = $2", [imageId, vehicleId]);
  if (!img) throw new HttpError(404, "Photo introuvable.");
  await query("DELETE FROM vehicle_images WHERE id = $1", [imageId]);
  await removeObject(img.storage_path).catch(() => {});
  if (img.is_primary) {
    await query(
      `UPDATE vehicle_images SET is_primary = TRUE
       WHERE id = (SELECT id FROM vehicle_images WHERE vehicle_id = $1 ORDER BY sort_order ASC, id ASC LIMIT 1)`,
      [vehicleId],
    );
  }
}

export async function reorderVehicleImages(vehicleId: number, items: any[]) {
  if (!Array.isArray(items)) throw new HttpError(400, "Liste de photos invalide.");
  await withTransaction(async (client) => {
    const primaryItem = items.find((it) => it && it.is_primary);
    if (primaryItem) {
      await client.query("UPDATE vehicle_images SET is_primary = FALSE WHERE vehicle_id = $1", [vehicleId]);
    }
    let idx = 0;
    for (const it of items) {
      const imageId = Number(it?.id);
      if (!Number.isInteger(imageId)) continue;
      const sortOrder = it.sort_order != null ? Number(it.sort_order) || 0 : idx;
      await client.query(
        `UPDATE vehicle_images SET sort_order = $1${primaryItem && Number(primaryItem.id) === imageId ? ", is_primary = TRUE" : ""}
         WHERE id = $2 AND vehicle_id = $3`,
        [sortOrder, imageId, vehicleId],
      );
      idx++;
    }
  });
}

export { pool };
