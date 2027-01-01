# TrailHelp SG — Local setup and reproduction

> For architecture, see [ARCHITECTURE.md](ARCHITECTURE.md). For the Tailwind
> build details, see [CSS.md](CSS.md). For Neon/Vercel testing, see [DEPLOY.md](DEPLOY.md).

All major steps to reproduce the running app locally, in order:

## 1. Prerequisites

- Node.js LTS, Git, a code editor.
- PostgreSQL installed locally, with a `postgres` superuser password.
- Create `.env` with your local credentials:

  ```
  PGHOST=localhost
  PGPORT=5432
  PGUSER=api_user
  PGPASSWORD=<your api_user password>
  PGDATABASE=trailhelp
  PORT=3000
  JWT_SECRET=<long random string>   # required for signing login tokens
  ```

## 2. Install dependencies

```powershell
npm install
```

(Installs express, helmet, dotenv, postgres, @turf/turf, cors, leaflet,
bcryptjs, express-rate-limit, jsonwebtoken, tailwindcss, etc.)

Authentication uses `bcryptjs` (the bcrypt implementation used by this project)
for password hashing, `express-rate-limit` for registration and login rate
limiting, and `jsonwebtoken` for signing login tokens. All are local npm
dependencies; run `npm install` from the repository root rather than installing
them globally.

### Leaflet map assets

The map uses local Leaflet files rather than a runtime CDN. Leaflet is declared
in `package.json`, so the `npm install` command above installs it. After the
install, copy the complete Leaflet distribution, including its marker images,
into the static UI folder:

```powershell
New-Item -ItemType Directory -Force public/vendor/leaflet
Copy-Item -Path node_modules/leaflet/dist/* -Destination public/vendor/leaflet -Recurse
```

`index.html` loads `vendor/leaflet/leaflet.css` and
`vendor/leaflet/leaflet.js`. Run these commands from the repository root before
starting the static server or testing the map. The npm install also updates
`package-lock.json`.

## 3. Database schema and role

As the `postgres` superuser:

```powershell
createdb -U postgres trailhelp      # one time only
psql -U postgres -d trailhelp
```

Then in psql:

```sql
\i db/schema.sql    -- users, badges, user_badges
\i db/trails.sql    -- trails table
-- Then the GRANT statements from db/login.sql (steps 2-4; skip CREATE ROLE):
GRANT CONNECT ON DATABASE trailhelp TO api_user;
GRANT USAGE ON SCHEMA public TO api_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO api_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO api_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO api_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO api_user;
```

## 4. Trail data (ingestion)

1. Download the NParks GeoJSON files into `data/raw/` (gitignored) — dataset IDs
   and download method: [data.gov.sg notes](data-gov-sg-nparks_2026-12-26_1933.md).
2. Generate the seed data:

   ```powershell
   node scripts/ingest-trails.js
   ```

   Outputs `data/review.csv` (manual review) and `data/trails.seed.json`.
3. Review `data/review.csv` (names, lengths, loop flags, fragments, disconnected rows).
4. Load into Postgres:

   ```powershell
   node scripts/seed-trails.js
   ```

   On a fresh database, expected: `248 inserted`. Subsequent runs skip existing
   slugs. Verify with:

   ```powershell
   psql -U postgres -d trailhelp -c "SELECT count(*) FROM trails;"
   ```

   Expected count: `248`.

## 5. Run the app locally

```powershell
# Terminal 1 — API
node app.js
# Terminal 2 — static UI (serves public/)
npx serve -l 5000 public
```

Open http://localhost:5000 — the page fetches `http://localhost:3000/api/trails`
(CORS allowlist includes `http://localhost:5000`). See [SECURITY.md](SECURITY.md)
for the CORS scenarios and trade-offs.

## 6. Tailwind CSS

- Edit classes in `public/index.html` / `public/trails.js`, brand colors in
  `tailwind.config.js`, or custom CSS in `src/input.css`.
- Rebuild the compiled stylesheet (defined as npm scripts in `package.json`):

  ```powershell
  npm run build:css     # one-off minified build
  npm run watch:css     # auto-rebuild on changes (development)
  ```

  Output: `public/styles.css` (linked by `index.html`). See [CSS.md](CSS.md)
  for the complete input/output table and deployment implications.

## 7. Verify

```powershell
curl http://localhost:3000/health                         # {"status":"ok"}
curl http://localhost:3000/api/trails                     # 248 trails (no geometry)
curl http://localhost:3000/api/trails/cnr-route-3         # detail + geometry
```

## 8. Production (later)

- **Neon:** create project, run `db/schema.sql` + `db/trails.sql` + grants, seed
  with `DATABASE_URL`.
- **Vercel:** add `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct)
  environment variables; deploys on push.
- **GitHub Pages:** Settings → Pages → Deploy from a branch → `master` / root;
  add `https://dominicchewbowei.github.io` to the CORS `allowedOrigins` in
  `app.js`, then push to redeploy Vercel.
