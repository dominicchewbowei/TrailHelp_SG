# Testing with Neon and Vercel

Walkthrough for deploying the TrailHelp SG API to **Vercel** with a **Neon** Postgres
database, and testing it end to end. Done in three small steps, verifying each before
moving on.

- [ ] Step 1 — Neon setup and local connection test
- [ ] Step 2 — Make the app deployable as a Vercel serverless function
- [ ] Step 3 — Deploy on Vercel and test

## Step 1 — Set up Neon and prove the connection locally

No code changes needed.

1. Go to [neon.com](https://neon.com), sign up (GitHub login is easiest), and create a
   **project**. Pick the region closest to Singapore if the console offers one (check
   the region list in the console — not verified here).
2. In the project's **Connect** dialog, copy **both** connection strings:
   - **Direct** string (hostname without `-pooler`) — for migrations/admin.
   - **Pooled** string (hostname with `-pooler`) — for the app at runtime.
3. In Neon's **SQL Editor**, run `db/schema.sql` (paste the file contents) to create
   the tables.
4. Create the app role in Neon (it does not exist there yet):

   ```sql
   CREATE ROLE api_user WITH LOGIN PASSWORD '<a-new-strong-password>';
   -- then run steps 2-4 from db/login.sql (the GRANT statements)
   ```

5. Test from your PC (proves network + SSL + credentials before Vercel is involved):

   ```powershell
   psql "<paste Neon DIRECT connection string here>" -c "SELECT current_user, current_database();"
   ```

   Expected: `api_user | <your database name>`.

## Step 2 — Make the app deployable on Vercel

Vercel runs the API as a **serverless function**: it *imports* the app instead of
letting it listen on a port. So `app.js` needs one small change at the bottom — only
start a local server when the file is run directly:

```js
// Only start a local server when run directly (node app.js);
// when Vercel imports this file, it just exports the app.
if (require.main === module) {
  app.listen(port, () => {
    console.log(`TrailHelp SG API listening on port ${port}`);
  });
}

module.exports = app;
```

Then create `api/index.js` so Vercel picks up the app:

```js
module.exports = require('../app');
```

Suggested commit message: `feat: make API deployable as Vercel serverless function`.

## Step 3 — Deploy and test on Vercel

1. Commit the Step 2 changes and `git push` (Vercel deploys from GitHub on every push).
2. At [vercel.com](https://vercel.com), sign up with GitHub → **Add New → Project** →
   import the `TrailHelp_SG` repo.
3. Add **Environment Variables** in the project settings:
   - Neon **pooled** connection string as `DATABASE_URL`
   - Neon **direct** connection string as `DATABASE_URL_UNPOOLED` (for migrations later)

   Note: the app currently reads `PG*` vars in `dbConfig.js` — update it to use
   `DATABASE_URL` when connecting the database properly.
4. Test: open `https://<your-project>.vercel.app/health` — expect `{"status":"ok"}`.
   The first visit may take a few seconds (Neon scales from zero; Vercel functions can
   cold-start too).

## Gotchas

- Use the **pooled** connection string for the app; the **direct** one for migrations.
- Neon **requires SSL** — its provided connection strings already include
  `sslmode=require`.
- Never commit connection strings or passwords: `.env` is gitignored locally, and
  production secrets live in Vercel's dashboard environment variables only.
- Vercel's free **Hobby** plan is for personal, non-commercial projects (fine for this
  student assignment — check Vercel's terms to be sure).
