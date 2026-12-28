// Seed loader for the trails table (action plan 4.1).
// Reads data/trails.seed.json (produced by scripts/ingest-trails.js) and inserts
// all trails with parameterised queries. Safe to re-run: existing slugs are skipped.
// Run db/trails.sql first to create the table.
// Connection: .env PG* vars locally; DATABASE_URL can be used for Neon later.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const postgresModule = require('postgres');
// postgres.js 4.x is ESM ("type": "module"); require() returns a namespace
// object, so the actual function is on .default
const postgres = postgresModule.default || postgresModule;

const ROOT = path.join(__dirname, '..');

// Local Postgres from .env; DATABASE_URL (Neon) can be used instead later.
const sql = process.env.DATABASE_URL
  ? postgres(process.env.DATABASE_URL)
  : postgres({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
    });

async function main() {
  const seed = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'data', 'trails.seed.json'), 'utf8')
  );
  console.log(`Seeding ${seed.length} trails...`);

  let inserted = 0;
  let skipped = 0;

  for (const t of seed) {
    const result = await sql`
      INSERT INTO trails (
        slug, name, park, difficulty, length_m, est_duration_min, trail_type,
        status, trailhead_lat, trailhead_lng, geometry, source, source_url, last_verified
      ) VALUES (
        ${t.slug}, ${t.name}, ${t.park}, ${t.difficulty}, ${t.length_m},
        ${t.est_duration_min}, ${t.trail_type}, ${t.status},
        ${t.trailhead_lat}, ${t.trailhead_lng}, ${sql.json(t.geometry)},
        ${t.source}, ${t.source_url}, ${t.last_verified}
      )
      ON CONFLICT (slug) DO NOTHING
      RETURNING id
    `;
    if (result.length > 0) inserted += 1;
    else skipped += 1;
  }

  console.log(`Done: ${inserted} inserted, ${skipped} skipped (already existed)`);
}

main()
  .catch(err => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
