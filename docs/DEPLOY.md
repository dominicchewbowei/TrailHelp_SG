# Neon + Vercel deployment guide

Walkthrough for deploying the TrailHelp SG Express API to **Vercel** with a
**Neon** PostgreSQL database, and testing it end to end.

> Current project note: the local API and UI flow has been tested, and the Vercel
> `/health` endpoint was verified earlier. The production Neon schema, seed data,
> and `/api/trails` flow still need to be configured and verified.
>
> Before deploying, make sure the branch connected to Vercel contains the latest
> `app.js`, `db.js`, `vercel.json`, and trail API commits. A successful health check
> alone does not prove that the latest routes or database are deployed.

## 1. Set up Neon and test the connection

1. Go to [neon.com](https://neon.com), sign up, and create a **project**. Choose the
   region closest to Singapore if the console offers one; verify the available regions
   in the console.
2. In the project's **Connect** dialog, copy both connection strings:
   - **Direct** string (hostname without `-pooler`) — for migrations and database
     administration.
   - **Pooled** string (hostname with `-pooler`) — for the app at runtime.
3. In Neon's **SQL Editor**, run the contents of `db/schema.sql` once to create the
   `users`, `badges`, and `user_badges` tables. Then run `db/trails.sql` to create the
   `trails` table. The schema script is intended for a fresh database; do not rerun its
   `CREATE TABLE` statements blindly.
4. Create the least-privilege application role in Neon:

   ```sql
   CREATE ROLE api_user WITH LOGIN PASSWORD '<a-new-strong-password>';
   ```

   Then apply the `GRANT` statements from steps 2–4 of `db/login.sql`. The local file
   uses `trailhelp` as the database name; replace that with the **actual Neon database
   name** if it differs. Skip the `CREATE ROLE` statement if the role already exists.

   Make sure the runtime connection string uses the `api_user` username and the password
   you just created. Otherwise, the app may connect as Neon's default owner instead of
   the least-privilege role.
5. Test the direct connection from your PC before involving Vercel:

   ```powershell
   psql "<neon-direct-connection-string>" -c "SELECT current_user, current_database();"
   ```

   The expected user and database are those in the connection string. If you are testing
   with the `api_user` credentials, `current_user` should be `api_user`.
6. Optionally test the app locally against Neon before deploying:
   - Add `DATABASE_URL=<neon-pooled-connection-string>` to your local `.env` file. It is
     gitignored, and both `db.js` and `scripts/seed-trails.js` prefer `DATABASE_URL` over
     the local `PG*` settings.
   - Seed and start the app:

     ```powershell
     node scripts/seed-trails.js
     node app.js
     ```

   On a fresh database, the seed should insert **248 trails**. Running it again should
   skip existing slugs rather than duplicate them.

## 2. Check the Vercel application configuration

The current repository already contains the required serverless changes:

- `app.js` exports the Express app and only calls `app.listen()` when run directly with
  `node app.js`. Vercel can import the exported app without opening a local port.
- `db.js` is the active database connection module. It uses `DATABASE_URL` when present,
  otherwise the local `PG*` variables. The older `dbConfig.js` file is not imported by
  `app.js`.
- `vercel.json` already builds `app.js` with `@vercel/node` and routes requests to it.
  **No `api/index.js` file is needed** with this configuration.

## 3. Deploy to Vercel and verify

1. Commit and push the relevant changes to the branch that Vercel is connected to. If
   you are working on `feature/data-ingestion` while Vercel deploys `master`, merge or
   otherwise deploy that branch first.
2. At [vercel.com](https://vercel.com), sign up with GitHub and import the
   `TrailHelp_SG` repository if it is not already connected. Use the repository root and
   the existing `vercel.json` configuration.
3. Add the environment variables in **Vercel project settings → Environment Variables**:

   | Name | Value | Purpose |
   |---|---|---|
   | `DATABASE_URL` | Neon pooled connection string using `api_user` credentials | Required by the current app and seed script |
   | `DATABASE_URL_UNPOOLED` | Neon direct connection string | Optional for manual migrations/admin; not read automatically by `db.js` |

4. Deploy and test these endpoints, replacing the base URL with your Vercel project URL
   if necessary:

   | Endpoint | Expected result |
   |---|---|
   | `https://trailhelpsg.vercel.app/health` | `{"status":"ok"}`; this does not query the database |
   | `https://trailhelpsg.vercel.app/api/trails` | JSON trail list; 248 trails when the seed is loaded |
   | `https://trailhelpsg.vercel.app/api/trails/cnr-route-3` | Trail detail including GeoJSON geometry |

   The first database request may be slow because Vercel functions can cold-start and
   Neon can scale to zero after inactivity.

If `/health` works but `/api/trails` fails, check the deployed branch, `DATABASE_URL`,
Neon grants, and whether the seed ran. Then inspect the Vercel function logs.

## Optional: GitHub Pages front end

When the static front end is deployed to GitHub Pages, add this exact origin to
`allowedOrigins` in `app.js` (it is currently commented out):

```js
'https://dominicchewbowei.github.io'
```

Do not include `/TrailHelp_SG/` in the CORS origin. Commit and push the change to the
Vercel deployment branch, then test the Pages page against the deployed API.
`public/trails.js` already selects the Vercel API when the page is not running locally.

## Gotchas

- Use the **pooled** connection string for the app; use the **direct** string for
  migrations and administration.
- Neon requires SSL. Its supplied connection strings normally include the required SSL
  parameters; do not remove them.
- Never commit connection strings, passwords, or `.env`. Keep production secrets in
  Vercel's environment variables and local secrets in the gitignored `.env` file.
- `/health` proves the function is reachable, not that Neon is connected or seeded.
- CORS origins must match the exact scheme, host, and port. Do not use `*` as a
  workaround for a Pages origin mismatch.
- Vercel's free **Hobby** plan is for personal, non-commercial projects. Check the current
  terms before relying on it for the assignment.
