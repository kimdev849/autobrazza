-- Événements analytics anonymes (trafic, véhicules, contacts commerciaux).
-- Aucune donnée personnelle : identifiants de session/visiteur aléatoires, pays/ville
-- dérivés des en-têtes Cloudflare lorsqu'ils sont disponibles.

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  event_type TEXT NOT NULL,
  path TEXT,
  visitor_id TEXT,
  session_id TEXT,
  vehicle_id BIGINT REFERENCES vehicles (id) ON DELETE SET NULL,
  source TEXT,
  referrer_domain TEXT,
  referrer_source TEXT,
  country TEXT,
  city TEXT,
  device_type TEXT,
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_vehicle ON analytics_events (vehicle_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor ON analytics_events (visitor_id, created_at DESC);

-- RLS activée par cohérence avec les autres tables (accès uniquement via le backend).
DO $$
BEGIN
  ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON TABLE analytics_events FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON TABLE analytics_events FROM authenticated';
  END IF;
END
$$;