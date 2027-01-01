const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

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
    const user = await userModel.createUser(username, passwordHash);

    return res.status(201).json({ user });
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
    const user = await userModel.getUserByUsername(username);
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
    const user = await userModel.getUserById(req.user.id);

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    return res.json({ user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { register, login, getMe };
