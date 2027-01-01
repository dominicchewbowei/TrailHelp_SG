const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getSql } = require('../db');

// Validate only the rules required for account creation.
function validateRegistration(body = {}) {
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return { error: 'Username must be 3 to 20 letters, numbers, or underscores.' };
  }
  if (password.length < 10) {
    return { error: 'Password must be at least 10 characters.' };
  }

  return { username, password };
}

// Login uses the same generic error for missing or incorrect credentials.
function validateLogin(body = {}) {
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return { error: 'Invalid username or password.' };
  }

  return { username, password };
}

// Handle account creation separately from the Express route definition.
async function register(req, res) {
  const { username, password, error } = validateRegistration(req.body);

  if (error) {
    return res.status(400).json({ error });
  }

  try {
    // Hash with cost 12; never store or log the plaintext password.
    const passwordHash = await bcrypt.hash(password, 12);
    const sql = await getSql();

    // Parameterized query prevents SQL injection; the unique index handles duplicates.
    const rows = await sql`
      INSERT INTO users (username, password_hash)
      VALUES (${username}, ${passwordHash})
      RETURNING id, username, created_at
    `;

    return res.status(201).json({ user: rows[0] });
  } catch (err) {
    // Postgres unique violation code 23505 means the username already exists.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Username is already taken.' });
    }

    console.error(err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}

// Handle login and issue a JWT only after verifying the password.
async function login(req, res) {
  const { username, password, error } = validateLogin(req.body);

  if (error) {
    return res.status(400).json({ error });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not configured');
    return res.status(500).json({ error: 'Something went wrong' });
  }

  try {
    const sql = await getSql();

    // Match usernames case-insensitively with a parameterized query.
    const rows = await sql`
      SELECT id, username, password_hash
      FROM users
      WHERE lower(username) = lower(${username})
    `;

    const user = rows[0];
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password_hash)
      : false;

    // Use one generic error so login does not reveal whether a username exists.
    if (!user || !passwordMatches) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    // The token contains only the user id and username, never the password hash.
    const token = jwt.sign(
      { username: user.username },
      process.env.JWT_SECRET,
      { subject: String(user.id), expiresIn: '1h' }
    );

    return res.json({
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}

// Return the current user after the route middleware has verified the JWT.
async function getMe(req, res) {
  try {
    const sql = await getSql();
    const rows = await sql`
      SELECT id, username, created_at
      FROM users
      WHERE id = ${req.user.id}
    `;

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    return res.json({ user: rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { register, login, getMe };
