-- Phase 4 hikes schema and relationships.
-- Run after db/schema.sql and db/trails.sql. Use the database owner role for DDL.

-- Active hikes may have no end time, distance, coverage, or path yet.
-- path is a simplified GeoJSON LineString; segments is a JSON list of
-- {mode, from_t, to_t} tracking segments.
CREATE TABLE IF NOT EXISTS hikes (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trail_id     BIGINT NOT NULL REFERENCES trails(id) ON DELETE RESTRICT,
  started_at   TIMESTAMPTZ NOT NULL,
  ended_at     TIMESTAMPTZ,
  distance_m   NUMERIC(12, 2),
  coverage_pct NUMERIC(5, 2),
  path         JSONB,
  verified     BOOLEAN NOT NULL DEFAULT FALSE,
  source       VARCHAR(20) NOT NULL,
  tracking_mode VARCHAR(20),
  segments     JSONB NOT NULL DEFAULT '[]'::jsonb,

  CHECK (source IN ('real', 'simulation')),
  CHECK (tracking_mode IS NULL OR tracking_mode IN ('gps', 'sensor', 'hybrid')),
  -- Simulation has no GPS/sensor tracking mode; real hikes must have one.
  CHECK (
    (source = 'simulation' AND tracking_mode IS NULL)
    OR (source = 'real' AND tracking_mode IS NOT NULL)
  ),
  CHECK (distance_m IS NULL OR distance_m >= 0),
  CHECK (coverage_pct IS NULL OR coverage_pct BETWEEN 0 AND 100),
  CHECK (ended_at IS NULL OR ended_at >= started_at)
);

-- The authenticated hikes list will query by the token's user id.
CREATE INDEX IF NOT EXISTS hikes_user_id_idx ON hikes(user_id);

-- Badge codes contain "trail:" plus the trail slug (up to 120 characters).
-- Match the trails table limits so every trail can have a badge definition.
ALTER TABLE badges ALTER COLUMN code TYPE VARCHAR(130);
ALTER TABLE badges ALTER COLUMN name TYPE VARCHAR(200);

-- Add the planned relationships without failing if this migration is rerun.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'badges'::regclass
      AND conname = 'badges_trail_id_fkey'
  ) THEN
    ALTER TABLE badges
      ADD CONSTRAINT badges_trail_id_fkey
      FOREIGN KEY (trail_id) REFERENCES trails(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'user_badges'::regclass
      AND conname = 'user_badges_hike_id_fkey'
  ) THEN
    ALTER TABLE user_badges
      ADD CONSTRAINT user_badges_hike_id_fkey
      FOREIGN KEY (hike_id) REFERENCES hikes(id) ON DELETE SET NULL;
  END IF;
END $$;
