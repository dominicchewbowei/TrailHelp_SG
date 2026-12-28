// Shared Postgres connection for the API (action plan 4.1).
// Uses .env PG* vars locally; DATABASE_URL can be used for Neon later.
// postgres.js 4.x is ESM ("type": "module"), so require() returns a namespace
// object - the actual function is on .default (same fix as seed-trails.js).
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
