# Deployment Preparation Test Report

## Checks completed

- `node --check` passed for `server.js`, `database/database.js`, `database/db.js`, `database/local-database.js`, and `database/check-db.js`.
- JSON parsing passed for `package.json` and `package-lock.json`.
- MySQL connection helper smoke tests passed for Railway `MYSQL_URL` and the individual Railway MySQL variables.
- Production mode correctly refuses to start in MySQL mode when no MySQL connection is configured; it does not silently switch to ephemeral JSON files.
- Local HTTP smoke test passed using a temporary `dotenv` test shim (not included in the ZIP): `/` and `/api/health` returned HTTP 200, and the database folder and environment example were not served publicly.
- Privacy smoke test passed: `/database/accounts.json`, `/database/profiles.json`, `/database/database.js`, and `/.env.example` returned HTTP 404 from the static server.

## Not verified in this workspace

- `npm ci` could not complete because the package registry request timed out in this environment. The Railway build will need to install the dependencies from `package-lock.json`.
- A live Railway deployment, remote Railway MySQL migration, generated public domain, and real browser/device camera permissions require the user's Railway account and cannot be verified from this workspace.
