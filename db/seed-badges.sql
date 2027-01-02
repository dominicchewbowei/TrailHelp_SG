-- Seed one badge definition for every trail.
-- Run after db/schema.sql, db/trails.sql, and db/hikes.sql.
-- Closed trails are included in the catalog; the API must reject earning
-- badges for closed trails. Existing badge codes are left unchanged.

INSERT INTO badges (code, name, description, trail_id)
SELECT
  'trail:' || slug,
  name,
  'Complete the ' || name || ' route to earn this badge.',
  id
FROM trails
ON CONFLICT (code) DO NOTHING;
