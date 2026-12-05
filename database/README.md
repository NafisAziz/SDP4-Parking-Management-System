# Database Folder

This folder contains the database-related files used by the SDP4 application.

## Files

- `database.js` — main database layer; creates/upgrades MySQL tables, imports legacy JSON data once, and exposes application database operations.
- `db.js` — builds the MySQL connection pool from Railway `MYSQL_URL`, Railway individual MySQL variables, or legacy TiDB `DB_*` variables.
- `local-database.js` — local JSON storage engine used for local development when JSON mode is selected.
- `check-db.js` — checks whether the configured database can initialize and connect. Run it from the project root with `npm run db:check`.
- `accounts.json`, `profiles.json`, `tickets.json`, `facility.json`, `sensors.json`, `logs.json`, `system-settings.json` — bundled legacy records used for the one-time MySQL import and/or local JSON development.
- `ev-booking-lives.json`, `ev-life-purchases.json` — local JSON storage files for EV booking lives and purchases. Local mode creates/updates them as needed.

## Important

- The relational MySQL schema is created and upgraded by `database.js` during server startup. A separate manual SQL import is not required.
- Keep this folder private because the JSON records may contain personal information and salted password hashes.
- Do not put database passwords or `.env` files in this folder or commit them to GitHub.
- On Railway, use `STORAGE_MODE=mysql` and a private MySQL service reference through `MYSQL_URL`. Railway's filesystem is not the persistent database.

See the project-root `DATABASE.md` and `RAILWAY-DEPLOY-BANGLA.md` for setup details.
