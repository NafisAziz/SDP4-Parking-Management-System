# Build and Smoke-Test Report

Checks performed while preparing this ZIP:

- `node --check` passed for `server.js`, `storage.js`, `db.js`, `check-db.js`, and `app.js`.
- All JSON seed files parsed successfully.
- Local HTTP smoke test passed for the homepage, frontend assets, health route, demo login, facility read, and sensor read.
- Public static-file checks confirmed that `server.js`, `db.js`, and environment example files are not served by the web server.
- Basic API access checks confirmed that unauthenticated users cannot create tickets or change facility settings, and that admin-only facility actions require an admin session.
- MySQL initialization, schema bootstrap, health check and demo login were tested using a mocked MySQL driver.

Not tested: a real Railway deployment or connection to the user's Railway database, because no Railway project credentials/database URL were supplied. Complete the deployment steps in `RAILWAY-DEPLOY-BANGLA.md` and verify `/api/health` returns `MySQL connected` after deployment.
