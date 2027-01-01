const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { getSql } = require('./db');

const router = express.Router();

// Limit registration attempts from each IP to reduce automated account creation.
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many registration attempts. Please try again later.' },
});

// Apply a separate limit to login attempts to reduce password guessing.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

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

router.post('/register', registerLimiter, async (req, res) => {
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
});

router.post('/login', loginLimiter, async (req, res) => {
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
});

module.exports = router;
