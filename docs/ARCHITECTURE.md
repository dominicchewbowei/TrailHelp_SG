# TrailHelp SG — Architecture

> For the project overview and documentation index, see [DESIGN.md](DESIGN.md).

## Architecture

### Production (planned)

```
Browser / phone → GitHub Pages (static front end: HTML + Tailwind + JS + Leaflet)
                        |  HTTPS (CORS allowlist)
                        v
              Vercel serverless function (Node + Express API)
                        |
                        +--> Neon hosted Postgres
                        +--> OneMap API (token kept server-side)
                        +--> NEA via data.gov.sg (weather)
```

### Local development (current)

```
Static server :5000  → public/ (index.html, trails.js, styles.css)
API server    :3000  → Express (app.js) + db.js
Postgres      :5432  → trailhelp database (api_user least-privilege role)
pgAdmin       :8080  → database admin UI
```

| Port | Service | Purpose |
|---|---|---|
| `3000` | Express API | JSON endpoints |
| `5000` | static server (`npx serve`) | serves `public/` UI |
| `5432` | PostgreSQL | `trailhelp` database |
| `8080` | pgAdmin | database admin UI |

## Technology stack

- **Front end:** vanilla JS modules + HTML + compiled Tailwind CSS (see [CSS.md](CSS.md)), Leaflet map (planned)
- **Back end:** Node + Express, postgres.js driver
- **Database:** PostgreSQL (local) / Neon (production)
- **Geo maths:** Turf.js (length, distance, simplify)
- **Security:** helmet, cors (origin allowlist), parameterised queries,
  bcrypt/argon2 + JWT (planned)

### Leaflet asset delivery: local files vs CDN

| Approach | Advantages | Disadvantages |
|---|---|---|
| **Local assets** — install `leaflet` and copy its distribution files into `public/vendor/leaflet/` | No runtime request to a JavaScript/CSS CDN; predictable, pinned version; files are served with the static GitHub Pages UI; fewer third-party and CSP dependencies. | Requires an install/copy step and extra files to maintain; Leaflet's default marker images must be copied too; updates require replacing the assets. OpenStreetMap tiles are still external. |
| **CDN** — load Leaflet CSS/JS from `unpkg` or `jsDelivr` in `index.html` | Quick setup with no frontend asset copy step; CDN caching can help across websites. | Depends on a third-party service at runtime; version updates can be less controlled; CSP, Subresource Integrity, availability, and offline/local development need consideration. OpenStreetMap tiles are still external. |

**Decision:** use local Leaflet assets for reproducible deployment and to avoid a
runtime JavaScript/CSS CDN. Pin the npm version and copy the complete Leaflet
`dist` folder, including `images/`. This does not make OpenStreetMap tiles
offline; tile requests remain external.

## Project structure

```
app.js                 ← Express app: middleware + routes (controller)
db.js                  ← shared Postgres connection (model)
public/                ← View: index.html, trails.js, styles.css
db/                    ← SQL schema: schema.sql, trails.sql, login.sql
scripts/               ← ingest-trails.js, seed-trails.js
data/                  ← raw GeoJSON (gitignored), review.csv, trails.seed.json
docs/                  ← DESIGN.md, ARCHITECTURE.md, SECURITY.md, CSS.md,
                         SETUP.md, DEPLOY.md, wireframes/, figma-export/
vercel.json            ← Vercel deploy configuration
```

## Data model

PostgreSQL tables:

- **users:** id, username (unique, case-insensitive), password_hash, created_at
- **trails:** id, slug (unique), name, park, difficulty, length_m, est_duration_min,
  trail_type, status, closure_* fields, trailhead_lat/lng, geometry (GeoJSON JSONB),
  source, source_url, last_verified
- **badges:** id, code, name, description, trail_id (nullable for global badges)
- **user_badges:** user_id, badge_id, hike_id (nullable), source, earned_at,
  primary key (user_id, badge_id)
- **hikes:** planned (Phase 4 — tracking)

Current seed: **248 trails** (87 Central Nature Reserve + 161 Park Connector Loop),
ingested from NParks GeoJSON datasets via data.gov.sg.

## API endpoints (current)

| Method | Path | Description |
|---|---|---|
| GET | `/` | hello message |
| GET | `/health` | health check (no DB calls) |
| GET | `/api/trails` | list trails (lightweight, no geometry) |
| GET | `/api/trails/:slug` | trail detail incl. GeoJSON geometry; 404 if missing |

Planned (action plan 4.3): auth (register/login/logout/me), trail filters,
route (OneMap proxy), weather, hikes, badges, account deletion.
