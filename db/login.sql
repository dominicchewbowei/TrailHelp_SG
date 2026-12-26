-- Reference script - EDIT BEFORE RUNNING.
-- Role api_user already exists, so step 1 is shown for reference only.
-- To create a NEW role: replace the placeholder password with a strong
-- one, then run all steps. Steps 2-4 are safe to re-run any time.


-- 1. Create the login role (choose a strong, unique password)
CREATE ROLE api_user WITH LOGIN PASSWORD 'choose-a-strong-password';

-- 2. Grant access to your database and schema
GRANT CONNECT ON DATABASE trailhelp TO api_user;
GRANT USAGE ON SCHEMA public TO api_user;

-- 3. Allow the app to read/write data (but not change structure)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO api_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO api_user;

-- 4. So tables you create LATER (trails, hikes...) are covered automatically
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO api_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO api_user;