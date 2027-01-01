const { getSql } = require('../db');

// User queries are kept here so controllers do not contain SQL.
async function createUser(username, passwordHash) {
  const sql = await getSql();
  const rows = await sql`
    INSERT INTO users (username, password_hash)
    VALUES (${username}, ${passwordHash})
    RETURNING id, username, created_at
  `;
  return rows[0];
}

// Username matching remains case-insensitive, as in the original controller.
async function getUserByUsername(username) {
  const sql = await getSql();
  const rows = await sql`
    SELECT id, username, password_hash
    FROM users
    WHERE lower(username) = lower(${username})
  `;
  return rows[0] || null;
}

// Return only public current-user fields; never select the password hash here.
async function getUserById(id) {
  const sql = await getSql();
  const rows = await sql`
    SELECT id, username, created_at
    FROM users
    WHERE id = ${id}
  `;
  return rows[0] || null;
}

module.exports = { createUser, getUserByUsername, getUserById };
