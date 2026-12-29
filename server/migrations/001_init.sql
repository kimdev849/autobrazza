-- Auto Brazza — schéma PostgreSQL initial (Supabase)
-- Toutes les informations inconnues restent NULL : aucune valeur inventée.

CREATE TABLE IF NOT EXISTS admin_users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id BIGSERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  version TEXT,
  year INTEGER NOT NULL CHECK (year >= 1950 AND year <= 2100),
  category TEXT NOT NULL,
  color TEXT,
  origin TEXT,
  price_xaf BIGINT NOT NULL CHECK (price_xaf >= 0),
  negotiable BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT 'Brazzaville',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'reserved', 'sold')),

  -- Caractéristiques mécaniques (toutes facultatives)
  transmission TEXT CHECK (transmission IN ('automatic', 'manual')),
  fuel TEXT,
  mileage INTEGER CHECK (mileage >= 0),
  displacement_cc INTEGER CHECK (displacement_cc > 0),
  power_hp INTEGER CHECK (power_hp > 0),
  doors SMALLINT CHECK (doors > 0),
  seats SMALLINT CHECK (seats > 0),
  drivetrain TEXT,
  engine TEXT,

  -- État et historique (facultatifs)
  condition TEXT,
  engine_condition TEXT,
  body_condition TEXT,
  maintenance_history TEXT,
  documents TEXT,
  available_from DATE,

  sort_order INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles (status);
CREATE INDEX IF NOT EXISTS idx_vehicles_category ON vehicles (category);
CREATE INDEX IF NOT EXISTS idx_vehicles_price ON vehicles (price_xaf);
CREATE INDEX IF NOT EXISTS idx_vehicles_year ON vehicles (year);
CREATE INDEX IF NOT EXISTS idx_vehicles_created ON vehicles (created_at DESC);

-- Galerie photos : le fichier lui-même vit dans Supabase Storage (ou stockage local en dev).
-- storage_path est le chemin dans le bucket, jamais le contenu binaire.
CREATE TABLE IF NOT EXISTS vehicle_images (
  id BIGSERIAL PRIMARY KEY,
  vehicle_id BIGINT NOT NULL REFERENCES vehicles (id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('exterior', 'interior', 'engine', 'other')),
  caption TEXT,
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_images_vehicle ON vehicle_images (vehicle_id, sort_order, id);
-- Une seule photo principale par véhicule.
CREATE UNIQUE INDEX IF NOT EXISTS idx_vehicle_images_one_primary ON vehicle_images (vehicle_id) WHERE is_primary;

CREATE TABLE IF NOT EXISTS vehicle_features (
  id BIGSERIAL PRIMARY KEY,
  vehicle_id BIGINT NOT NULL REFERENCES vehicles (id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'equipment' CHECK (kind IN ('equipment', 'option')),
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_vehicle_features_vehicle ON vehicle_features (vehicle_id, kind, sort_order, id);

-- Historique des prix : chaque changement de prix conserve l'ancienne et la nouvelle valeur.
CREATE TABLE IF NOT EXISTS vehicle_price_history (
  id BIGSERIAL PRIMARY KEY,
  vehicle_id BIGINT NOT NULL REFERENCES vehicles (id) ON DELETE CASCADE,
  old_price_xaf BIGINT NOT NULL,
  new_price_xaf BIGINT NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  changed_by TEXT,
  source TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('admin', 'creation', 'import')),
  note TEXT
);

CREATE INDEX IF NOT EXISTS idx_price_history_vehicle ON vehicle_price_history (vehicle_id, changed_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS assistant_faq (
  id BIGSERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prospects : les informations personnelles (nom, téléphone, budget) restent facultatives
-- et ne sont jamais transmises à l'IA publique ni exposées par les routes publiques.
CREATE TABLE IF NOT EXISTS assistant_leads (
  id BIGSERIAL PRIMARY KEY,
  message TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  vehicle_id BIGINT REFERENCES vehicles (id) ON DELETE SET NULL,
  vehicle_name TEXT,
  vehicle_interested TEXT,
  budget_xaf BIGINT CHECK (budget_xaf >= 0),
  prospect_name TEXT,
  prospect_phone TEXT,
  source TEXT NOT NULL DEFAULT 'assistant' CHECK (source IN ('site', 'assistant', 'whatsapp')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'handled')),
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON assistant_leads (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_created ON assistant_leads (created_at DESC);

-- Sécurité : RLS activée sur toutes les tables, sans aucune politique pour anon/authenticated.
-- La Data API Supabase n'expose donc rien. Seul le backend (connexion PostgreSQL directe,
-- ou clé service_role côté serveur pour Storage) lit et écrit.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admin_users', 'vehicles', 'vehicle_images', 'vehicle_features',
    'vehicle_price_history', 'assistant_faq', 'site_settings', 'assistant_leads'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;

  -- Sur Supabase, retirer aussi les droits par défaut des rôles exposés par la Data API.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated';
  END IF;
END
$$;
