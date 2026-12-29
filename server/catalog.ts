import { query, queryOne } from "./db";
import { publicUrl } from "./storage";
import { transmissionCode, transmissionLabel } from "./models";

/**
 * Fonctions de LECTURE dédiées à l'assistant IA (et au comparateur).
 * - Lecture seule : aucune écriture en dehors de createAssistantLead.
 * - Véhicules publiés uniquement (statut « published »).
 * - Aucune donnée interne : ni notes commerciales, ni prospects, ni brouillons.
 */

export type CatalogVehicle = {
  id: number;
  reference: string;
  slug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  price: number;
  price_xaf: number;
  negotiable: boolean;
  category: string;
  mileage: number | null;
  engine: string | null;
  transmission: string | null;
  fuel: string | null;
  displacement_cc: number | null;
  power_hp: number | null;
  doors: number | null;
  seats: number | null;
  drivetrain: string | null;
  color: string | null;
  origin: string | null;
  condition: string | null;
  engine_condition: string | null;
  body_condition: string | null;
  maintenance_history: string | null;
  documents: string | null;
  available_from: string | null;
  location: string;
  description: string;
  status: string;
  photo_urls: string[];
  features: { kind: string; label: string }[];
};

export type SearchFilters = {
  maxPrice?: number;
  minPrice?: number;
  categories?: string[];
  transmission?: string;
  location?: string;
  fuel?: string;
  maxMileage?: number;
  negotiable?: boolean;
  brand?: string;
  model?: string;
  limit?: number;
  offset?: number;
};

function mapRow(row: any, photoUrls: string[], features: { kind: string; label: string }[]): CatalogVehicle {
  return {
    id: row.id,
    reference: row.reference,
    slug: row.slug,
    brand: row.brand,
    model: row.model,
    version: row.version,
    year: row.year,
    price: Number(row.price_xaf),
    price_xaf: Number(row.price_xaf),
    negotiable: !!row.negotiable,
    category: row.category,
    mileage: row.mileage,
    engine: row.engine,
    transmission: transmissionLabel(row.transmission),
    fuel: row.fuel,
    displacement_cc: row.displacement_cc,
    power_hp: row.power_hp,
    doors: row.doors,
    seats: row.seats,
    drivetrain: row.drivetrain,
    color: row.color,
    origin: row.origin,
    condition: row.condition,
    engine_condition: row.engine_condition,
    body_condition: row.body_condition,
    maintenance_history: row.maintenance_history,
    documents: row.documents,
    available_from: row.available_from
      ? row.available_from instanceof Date
        ? row.available_from.toISOString().slice(0, 10)
        : String(row.available_from).slice(0, 10)
      : null,
    location: row.location,
    description: row.description,
    status: row.status,
    photo_urls: photoUrls,
    features,
  };
}

async function hydrateCatalog(rows: any[]): Promise<CatalogVehicle[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [imgRows, featRows] = await Promise.all([
    query<{ vehicle_id: number; storage_path: string }>(
      "SELECT vehicle_id, storage_path FROM vehicle_images WHERE vehicle_id = ANY($1::bigint[]) ORDER BY is_primary DESC, sort_order ASC, id ASC",
      [ids],
    ),
    query<{ vehicle_id: number; kind: string; label: string }>(
      "SELECT vehicle_id, kind, label FROM vehicle_features WHERE vehicle_id = ANY($1::bigint[]) ORDER BY kind ASC, sort_order ASC, id ASC",
      [ids],
    ),
  ]);
  const photos = new Map<number, string[]>();
  for (const i of imgRows) {
    if (!photos.has(i.vehicle_id)) photos.set(i.vehicle_id, []);
    photos.get(i.vehicle_id)!.push(publicUrl(i.storage_path));
  }
  const feats = new Map<number, { kind: string; label: string }[]>();
  for (const f of featRows) {
    if (!feats.has(f.vehicle_id)) feats.set(f.vehicle_id, []);
    feats.get(f.vehicle_id)!.push({ kind: f.kind, label: f.label });
  }
  return rows.map((r) => mapRow(r, photos.get(r.id) || [], feats.get(r.id) || []));
}

/** searchAvailableVehicles(filters) — uniquement les véhicules publiés. */
export async function searchAvailableVehicles(filters: SearchFilters = {}): Promise<CatalogVehicle[]> {
  const where: string[] = ["status = 'published'"];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace("$?", `$${params.length}`));
  };
  if (filters.maxPrice != null) add("price_xaf <= $?", filters.maxPrice);
  if (filters.minPrice != null) add("price_xaf >= $?", filters.minPrice);
  if (filters.maxMileage != null) add("mileage IS NOT NULL AND mileage <= $?", filters.maxMileage);
  if (filters.negotiable != null) where.push(filters.negotiable ? "negotiable = TRUE" : "negotiable = FALSE");
  if (filters.categories?.length) {
    params.push(filters.categories.map((c) => c.toLowerCase()));
    where.push(`lower(category) = ANY($${params.length}::text[])`);
  }
  if (filters.transmission) {
    const code = transmissionCode(filters.transmission);
    if (code) add("transmission = $?", code);
  }
  if (filters.location) add("location ILIKE $?", `%${filters.location}%`);
  if (filters.fuel) add("fuel ILIKE $?", `%${filters.fuel}%`);
  if (filters.brand) add("brand ILIKE $?", filters.brand);
  if (filters.model) add("model ILIKE $?", filters.model);

  let sql = `SELECT * FROM vehicles WHERE ${where.join(" AND ")} ORDER BY sort_order ASC, created_at DESC, id DESC`;
  if (filters.limit != null) {
    params.push(filters.limit);
    sql += ` LIMIT $${params.length}`;
  }
  if (filters.offset != null) {
    params.push(filters.offset);
    sql += ` OFFSET $${params.length}`;
  }
  const rows = await query(sql, params);
  return hydrateCatalog(rows);
}

/** getVehicleDetails(vehicleIdOrReference) — véhicule publié uniquement. */
export async function getVehicleDetails(idOrRef: string | number): Promise<CatalogVehicle | null> {
  const s = String(idOrRef);
  const row = /^\d+$/.test(s)
    ? await queryOne("SELECT * FROM vehicles WHERE id = $1 AND status = 'published'", [Number(s)])
    : await queryOne("SELECT * FROM vehicles WHERE reference = $1 AND status = 'published'", [s]);
  if (!row) return null;
  return (await hydrateCatalog([row]))[0] ?? null;
}

/** compareVehicles(ids) — renvoie uniquement les véhicules demandés qui sont publiés. */
export async function compareVehicles(ids: number[]): Promise<CatalogVehicle[]> {
  const clean = ids.filter((n) => Number.isInteger(n) && n > 0).slice(0, 3);
  if (!clean.length) return [];
  const rows = await query(
    "SELECT * FROM vehicles WHERE id = ANY($1::bigint[]) AND status = 'published' ORDER BY price_xaf ASC",
    [clean],
  );
  return hydrateCatalog(rows);
}

const PUBLIC_SETTING_KEYS = [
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
];

const SETTING_DEFAULTS: Record<string, string> = {
  site_name: "Auto Brazza",
  phone: "+242 06 781 14 62",
  whatsapp: "242067811462",
  location: "Brazzaville | Pointe-Noire",
  assistant_info: "",
};

/** getBusinessInformation() — informations commerciales publiques uniquement (liste blanche). */
export async function getBusinessInformation(): Promise<Record<string, string>> {
  const rows = await query<{ key: string; value: string }>(
    "SELECT key, value FROM site_settings WHERE key = ANY($1::text[])",
    [PUBLIC_SETTING_KEYS],
  );
  const out: Record<string, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

/** getAssistantFAQ() — questions fréquentes publiées uniquement. */
export async function getAssistantFAQ(): Promise<{ id: number; question: string; answer: string }[]> {
  return query(
    "SELECT id, question, answer FROM assistant_faq WHERE published = TRUE ORDER BY sort_order ASC, id ASC",
  );
}

/**
 * Indique si un véhicule nommé existe mais n'est plus proposé (réservé, vendu, brouillon).
 * Renvoie uniquement le strict nécessaire pour dire « indisponible » : jamais de prix ni de détail interne.
 */
export async function listUnavailableVehicles(): Promise<
  { id: number; brand: string; model: string; year: number; status: string }[]
> {
  return query(
    "SELECT id, brand, model, year, status FROM vehicles WHERE status <> 'published' ORDER BY id DESC",
  );
}

/** Enregistre une demande de contact issue de l'assistant (aucune donnée personnelle collectée ici). */
export async function createAssistantLead(input: {
  message: string;
  label: string;
  vehicleId: number | null;
  vehicleName: string | null;
  vehicleInterested: string | null;
  budgetXaf: number | null;
}): Promise<void> {
  await query(
    `INSERT INTO assistant_leads (message, label, vehicle_id, vehicle_name, vehicle_interested, budget_xaf, source)
     VALUES ($1, $2, $3, $4, $5, $6, 'assistant')`,
    [
      input.message.slice(0, 500),
      input.label || "Demande de contact",
      input.vehicleId,
      input.vehicleName,
      input.vehicleInterested,
      input.budgetXaf,
    ],
  );
}
