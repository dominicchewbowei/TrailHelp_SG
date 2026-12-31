# TrailHelp SG

Our pocket trail buddy for Singapore. Find a trail, dodge the rain, hike it, and collect badges along the way.

> Find it. Hike it. Badge it.

TrailHelp SG is a solo FED assignment for beginner hikers in Singapore. The planned app will help users choose an NParks trail, check its status and weather, find directions, record a hike, and earn a completion badge.

## Project vision

The planned MVP will let users:

- Explore NParks trails on an interactive map, including closed trails and their status.
- Check weather and trail closures before heading out.
- Get directions to the trailhead.
- Record a hike using GPS, motion sensors as a fallback, or simulation mode.
- Create an account and earn or reset completion badges tied to that account.

Accounts will be required for the app; guest mode is not planned.

## Current progress

### Completed

- Ingested NParks GeoJSON data for Central Nature Reserve and Park Connector Loop trails.
- Created the local PostgreSQL schema for `users`, `trails`, `badges`, and `user_badges`, with a least-privilege `api_user` role.
- Seeded **248 trails** into the local `trailhelp` database: 87 Central Nature Reserve trails and 161 Park Connector Loop trails.
- Built an Express API with Helmet, a local CORS origin allowlist, and parameterised database queries.
- Built a minimal trails UI with a trail list, trail detail view, back button, and loading/error states.
- Built an interactive Leaflet map with locally served assets, trailhead markers,
  filter-synchronized markers, selected-route drawing/zooming, and filter-aware
  route visibility.
- Converted the UI to Tailwind CSS and added reproducible CSS build scripts:
  - `npm run build:css` — one-off minified build.
  - `npm run watch:css` — rebuild while developing.
- Manually tested the local API and full UI flow, including trail list and detail requests.
- Prepared wireframes v3.1 and a static Figma export under `docs/`.

### Deployment status

- The Express API is deployed on Vercel at <https://trailhelpsg.vercel.app/>; its `/health` endpoint was verified.
- The static front end is deployed on GitHub Pages at <https://dominicchewbowei.github.io/TrailHelp_SG/>.
- The production Neon-backed `/api/trails` endpoint was verified to return 248 trails.

### Still to do

- Onboarding, create-account, and login screens.
- Authentication, weather/directions proxies, hikes, badges, and all three tracking modes.
- Formal testing plan, cross-browser/phone testing, and final project documentation.

## Architecture

```text
Static UI (local :5000; GitHub Pages deployed)
                    |
                    v
Express API (local :3000; Vercel deployment)
                    |
                    v
PostgreSQL (local :5432; Neon production)
```

OneMap directions and NEA weather will later be proxied through the server so API tokens and credentials stay off the front end.

## Technology stack

- **Front end:** HTML, vanilla JavaScript, compiled Tailwind CSS, and Leaflet with OpenStreetMap tiles.
- **Back end:** Node.js and Express.
- **Database:** PostgreSQL with the `postgres` JS driver; Neon for production.
- **Geo data:** Turf.js for trail measurements and geometry processing.
- **Security:** Helmet, CORS origin allowlist, parameterised queries, and a least-privilege database role.
- **Design:** Figma wireframes and a static Figma HTML export.

## Current API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/` | API hello message |
| GET | `/health` | Health check without a database query |
| GET | `/api/trails` | List trails without geometry |
| GET | `/api/trails/:slug` | Trail detail including GeoJSON geometry; returns 404 when missing |

## Local development

### Prerequisites

- Node.js LTS and npm.
- Git.
- PostgreSQL installed locally.

Install dependencies:

```powershell
npm install
```

Create `.env` with your local credentials:

```text
PGHOST=localhost
PGPORT=5432
PGUSER=api_user
PGPASSWORD=<your-api-user-password>
PGDATABASE=trailhelp
PORT=3000
```

Set up the local database as the `postgres` superuser. The `createdb` command is only needed once:

```powershell
createdb -U postgres trailhelp
psql -U postgres -d trailhelp -f db/schema.sql
psql -U postgres -d trailhelp -f db/trails.sql
```

Apply the `GRANT` statements in [`db/login.sql`](db/login.sql), skipping its `CREATE ROLE` statement if `api_user` already exists. Then load the committed seed data:

```powershell
node scripts/seed-trails.js
```

Start the API and static UI in separate terminals:

```powershell
node app.js
npx serve -l 5000 public
```

Open <http://localhost:5000>. The UI calls the API at <http://localhost:3000>.

After changing Tailwind classes, `tailwind.config.js`, or `src/input.css`, rebuild the committed stylesheet:

```powershell
npm run build:css
```

Verify the local API:

```powershell
curl http://localhost:3000/health
curl http://localhost:3000/api/trails
```

The trails endpoint should return the seeded 248 trails.

## Trail data pipeline

Raw GeoJSON files are kept in `data/raw/`, which is gitignored. The ingestion script groups and processes the trail segments, while `data/review.csv` records items that may need manual review.

With the raw datasets available, regenerate the seed files with:

```powershell
node scripts/ingest-trails.js
node scripts/seed-trails.js
```

The ingestion currently flags fragments and disconnected segments for later cleanup rather than silently changing the source data.

## Design and resources

- [Figma design](https://www.figma.com/design/ZGLa64FGEAXDW4AG1YOl8i/TrailHelp-SG)
- Wireframes v3.1: `docs/wireframes/`
- Static Figma export: `docs/figma-export/`
- NParks trail data: [data.gov.sg](https://data.gov.sg/)

## Good to know

Trail information can become out of date, especially closures. Always follow on-site signs and official NParks notices.

Trail data comes from NParks via data.gov.sg under the Singapore Open Data Licence; credit NParks and data.gov.sg.

*Made as a student project for the FED assignment.*
