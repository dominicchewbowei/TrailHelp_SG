const path = require('path');

// Load the project .env regardless of the folder used to start the API.
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const authController = require('./controllers/authController');
const { authenticateToken } = require('./middlewares/authMiddleware');
// Previous synchronous import (kept for reference):
// const sql = require('./db');
const { getSql } = require('./db');

const app = express();
const port = process.env.PORT || 3000;

// CORS: allow only specific origins to call the API from the browser.
// Local static server (option A) uses :5000; add the GitHub Pages origin
// here when deploying the front end to GitHub Pages.
const allowedOrigins = [
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'https://dominicchewbowei.github.io', // GitHub Pages (add when deploying)
];

// Security headers from helmet, using the strict defaults for now.
// The front end will be hosted separately on GitHub Pages, so this CSP
// only applies if we ever serve pages from Express ourselves. If we
// later need Google Fonts (Inter) from this server, we'll add narrow
// style-src/font-src exceptions here instead of loosening everything.
app.use(helmet());

// Apply CORS with the origin allowlist (also handles preflight OPTIONS).
app.use(cors({ origin: allowedOrigins }));

// Parse JSON request bodies, capped to guard against oversized payloads
// (hike uploads with GPS points will need a larger limit later - plan 6.1).
app.use(express.json({ limit: '100kb' }));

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

// Auth routes use the same controller and middleware pattern as the other API routes.
app.post('/api/auth/register', registerLimiter, authController.register);
app.post('/api/auth/login', loginLimiter, authController.login);
app.get('/api/auth/me', authenticateToken, authController.getMe);

// Hello world route: proves the API is up after deployment (plan 4.4).
app.get('/', (req, res) => {
  res.json({ message: 'TrailHelp SG API is running' });
});

// Health check: Render and uptime monitors ping this to see if the
// service is alive. Keep it free of any database calls so it stays cheap.
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Trail routes require a verified JWT; the health check remains public.
// List trails (lightweight: no geometry, so the list stays small).
app.get('/api/trails', authenticateToken, async (req, res) => {
  try {
    // Load postgres@4 lazily; dynamic import() is asynchronous.
    const sql = await getSql();
    const trails = await sql`
      SELECT id, slug, name, park, difficulty, length_m, est_duration_min,
             trail_type, status, trailhead_lat, trailhead_lng, source
      FROM trails
      ORDER BY name
    `;
    res.json(trails);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// Trail detail by slug, including GeoJSON geometry for the map.
// The slug comes from the URL, so it is passed as a query parameter
// (never string-built SQL) - this prevents SQL injection.
app.get('/api/trails/:slug', authenticateToken, async (req, res) => {
  try {
    // Load postgres@4 lazily; dynamic import() is asynchronous.
    const sql = await getSql();
    const rows = await sql`
      SELECT id, slug, name, park, difficulty, length_m, est_duration_min,
             trail_type, status, trailhead_lat, trailhead_lng, geometry,
             source, source_url
      FROM trails
      WHERE slug = ${req.params.slug}
    `;
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Trail not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// Only start a local server when run directly (node app.js);
// when Vercel imports this file, it just exports the app.
if (require.main === module) {
  app.listen(port, () => {
    console.log(`TrailHelp SG API listening on port ${port}`);
  });
}

// Graceful shutdown: stop accepting new HTTP connections first (so
// in-flight requests get to finish instead of being cut off), then
// close the database pool here in the future when database is implemented, then exit.
process.on('SIGINT', async () => {
  console.log('Server is gracefully shutting down');
  process.exit(0);
});

module.exports = app;
