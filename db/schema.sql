-- TrailHelp SG database schema (Phase 2: accounts + badges)
-- Create the database first:  createdb -U postgres trailhelp
-- Load this file:             psql -U postgres -d trailhelp -f db/schema.sql
-- Trails and hikes tables come in later phases; trail_id/hike_id below are
-- intentionally plain nullable columns (no FK yet) until those tables exist.

-- USERS: account + credential. "Login" is not a table - it is username +
-- password_hash verified in the app (bcrypt/argon2 compare). Never store plaintext.
CREATE TABLE users (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      VARCHAR(50) NOT NULL,
  password_hash TEXT NOT NULL,   -- hash is long (~100 chars); TEXT is future-proof
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Case-insensitive uniqueness: prevents 'Dominic' and 'dominic' both existing
CREATE UNIQUE INDEX users_username_unique ON users (lower(username));

-- BADGES: the catalog. One row per badge definition.
CREATE TABLE badges (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        VARCHAR(50) NOT NULL UNIQUE,  -- e.g. 'trail:macritchie', 'first_hike'
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  trail_id    BIGINT,   -- nullable: NULL = global badge; FK added when trails table exists (Phase 1)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- USER_BADGES: the join. One row = one user has earned one badge.
CREATE TABLE user_badges (
  user_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- account deletion (privacy) removes badges
  badge_id  BIGINT NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  hike_id   BIGINT,   -- nullable; FK + ON DELETE SET NULL added when hikes table exists (Phase 4)
  source    VARCHAR(20) NOT NULL DEFAULT 'real'
            CHECK (source IN ('real', 'simulation_gps', 'simulation_nogps')),  -- labels simulated badges
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)  -- prevents earning the same badge twice; reset = DELETE this row
);
