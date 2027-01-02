// Shared Postgres connection for the API and seed script.
// postgres@4 is ESM-only, so it is loaded with dynamic import() from CommonJS.
const path = require('path');

// Load the project .env regardless of the folder used to start scripts.
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Cache the Promise so repeated requests reuse one connection pool.
let sqlPromise;

// Dynamic import() is asynchronous, so callers must await this function.
async function getSql() {
  if (!sqlPromise) {
    sqlPromise = import('postgres').then(postgresModule => {
      // Dynamic import() exposes the ESM default export as .default.
      const postgres = postgresModule.default || postgresModule;

      return process.env.DATABASE_URL
        ? postgres(process.env.DATABASE_URL)
        : postgres({
            host: process.env.PGHOST || 'localhost',
            port: Number(process.env.PGPORT || 5432),
            user: process.env.PGUSER,
            password: process.env.PGPASSWORD,
            database: process.env.PGDATABASE,
          });
    });
  }

  return sqlPromise;
}

module.exports = { getSql };

// Previous require()-based approach (kept for reference):
/*
require('dotenv').config();
const postgresModule = require('postgres');
const postgres = postgresModule.default || postgresModule;

const sql = process.env.DATABASE_URL
  ? postgres(process.env.DATABASE_URL)
  : postgres({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
    });

module.exports = sql;
*/
