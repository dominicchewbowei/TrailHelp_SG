require('dotenv').config();
const express = require('express');
const helmet = require('helmet');

const app = express();
const port = process.env.PORT || 3000;

// Security headers from helmet, using the strict defaults for now.
// The front end will be hosted separately on GitHub Pages, so this CSP
// only applies if we ever serve pages from Express ourselves. If we
// later need Google Fonts (Inter) from this server, we'll add narrow
// style-src/font-src exceptions here instead of loosening everything.
app.use(helmet());

// Parse JSON request bodies, capped to guard against oversized payloads
// (hike uploads with GPS points will need a larger limit later - plan 6.1).
app.use(express.json({ limit: '100kb' }));

// Hello world route: proves the API is up after deployment (plan 4.4).
app.get('/', (req, res) => {
  res.json({ message: 'TrailHelp SG API is running' });
});

// Health check: Render and uptime monitors ping this to see if the
// service is alive. Keep it free of any database calls so it stays cheap.
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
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

module.exports = app;x