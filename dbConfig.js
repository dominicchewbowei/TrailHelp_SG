require('dotenv').config();
const postgres = require('postgres');

// Postgres.js manages its own connection pool internally — unlike `pg`,
// there's no separate Pool object and no idle-client error event to
// wire up manually.
const sql = postgres({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  username: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  max: 10,
  idle_timeout: 30, // seconds (pg used idleTimeoutMillis, i.e. milliseconds)
  // Fires on every query executed anywhere in the app — no need to
  // instrument each model function individually. Logged at trace
  // level specifically: silent by default (LOG_LEVEL=info), only
  // appears when explicitly turned up. Tagged with the current
  // request's correlation id (if any — e.g. absent for scripts/
  // seedUsers.js, which never goes through requestContext), so a
  // query can be traced back to the HTTP request that caused it.
  debug: (connection, query, parameters) => {
    const { requestId } = getRequestContext();
    logger.trace({ requestId, connection, query, parameters }, 'DB query');
  },
});

module.exports = sql;
