# SDP4 Parking Management System — Railway Full Hosting

This version is prepared for a **fully hosted demo**:

- Frontend: served by the Node.js application on Railway
- Backend: Node.js on Railway
- Database: Railway MySQL
- Access: one public HTTPS URL from any computer or phone

The browser talks to the same-origin `/api/...` routes. You do not need to run Node.js on your own computer after deployment.

> This is a student demonstration setup, not a production parking/payment system. The demo login credentials are public by design. Do not store real NID, licence, payment or other sensitive personal information in this demo.

## 1. Files in this project

- `server.js` — serves the website and handles the API
- `app.js`, `index.html`, `style.css` — existing frontend
- `db.js` — connects to Railway MySQL using the private `MYSQL_URL` reference
- `storage.js` — saves and loads the existing application collections from MySQL
- `database/schema.sql` — MySQL table definitions (also created automatically)
- `database/seed-data/` — initial demonstration data
- `check-db.js` — optional database connection test

The first successful app start creates the required tables and imports the sample data once. Later restarts load the existing MySQL records and do not re-import the sample data over your changes.

## 2. Upload the project to GitHub

1. Extract the ZIP file.
2. Open the extracted `project` folder.
3. Create a new GitHub repository, for example `SDP4`.
4. Upload the **contents inside `project`** to the repository root. The root of GitHub must directly show `package.json`, `server.js`, `index.html`, `app.js`, `db.js` and `storage.js`.
5. Do not upload your real `.env` file. It is ignored by `.gitignore`.

Do not upload the outer ZIP or an extra nested folder containing all the files; Railway must be able to find `package.json` at the repository root.

## 3. Create the Railway services

1. Sign in at <https://railway.com/> and create a new project.
2. Choose **Deploy from GitHub Repo** and select your `SDP4` repository. Railway detects Node.js from `package.json` and uses `npm start`.
3. In the same Railway project, click **New** (or the `+` button) → **Database** → **MySQL**.
4. Wait until the MySQL service is deployed.
5. Return to the Node.js web service and open its **Variables** tab.

## 4. Add the web service variables

Add these variables to the **Node.js web service** (not to the MySQL service):

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `STORAGE_MODE` | `mysql` |
| `MYSQL_URL` | Add a Railway variable reference to your MySQL service's `MYSQL_URL` |
| `DB_SSL` | `false` |
| `DB_CONNECTION_LIMIT` | `5` |

For `MYSQL_URL`, use Railway's **Add Reference** option and select your MySQL service → `MYSQL_URL`. The resulting reference normally looks like:

```text
${{MySQL.MYSQL_URL}}
```

If your database service has a different name, Railway will show the matching reference for that service. Use the reference selector rather than typing a real password into source code.

**Important:** The app and database are in the same Railway project, so use the private `MYSQL_URL` connection. You do not need to enable MySQL Public Networking/TCP Proxy for the hosted app. This avoids exposing the database publicly and avoids using the public TCP proxy for app-to-database traffic.

Do not set a fixed `PORT`; Railway supplies it automatically.

## 5. Deploy and create the public website URL

1. Trigger a deployment if Railway has not started one automatically.
2. Open the web service → **Settings** → **Networking**.
3. Choose **Generate Domain**. Railway will create an HTTPS URL such as `your-service.up.railway.app`.
4. (Recommended) In the web service's **Settings → Deploy**, set the healthcheck path to `/api/health`.
5. Open the URL in a browser.
6. Test the database health endpoint by opening `https://YOUR-DOMAIN/api/health`.

A successful response should contain values similar to:

```json
{
  "ok": true,
  "storage": "mysql",
  "database": "MySQL connected"
}
```

The exact timestamp will be different.

If the health endpoint does not return `ok: true`, open the web service's **Deployments → View Logs** and check the database connection error. Most often the `MYSQL_URL` variable reference is missing or points to the wrong service.

## 6. Demo login

| Role | Email | Password |
|---|---|---|
| Admin | `admin@parking-system.test` | `admin123` |
| Driver | `driver@parking-system.test` | `user123` |

These demo accounts are seeded into the MySQL users table on first initialization. Passwords are stored as scrypt hashes, not plain text.

The demo administrator is the account allowed to manage demo access and create additional admin accounts in the current UI.

## 7. Important Railway settings

- Keep the web service at **one replica** for this demo. The current application keeps a small in-memory cache and login sessions in the Node.js process; multiple replicas would need shared session storage and cache invalidation.
- Keep the MySQL service running in the same Railway project as the web service.
- Do not delete the MySQL service or its volume if you want to preserve demo records.
- The generated public domain serves both the frontend and backend; the frontend API calls remain same-origin.
- Camera/QR scanning features that require browser camera access need the HTTPS Railway domain and the browser's camera permission.

## 8. Optional: run locally against Railway MySQL

You do not need this for the fully hosted website. Use it only if you want to test the same cloud database from your own computer.

1. Copy `.env.example` to `.env`.
2. In Railway MySQL → **Settings → Networking**, enable Public Networking/TCP Proxy if available for your plan.
3. Copy `MYSQL_PUBLIC_URL` from Railway into `.env`.
4. Keep `DB_SSL=true` for the public connection example.
5. Run:

```bash
npm install
npm run db:check
npm start
```

Then open `http://localhost:3000`.

The hosted deployment itself uses the private `MYSQL_URL` reference and does not need the public database URL.

## 9. Troubleshooting

**Build fails**
- Check that `package.json` is at the GitHub repository root.
- Check Railway build logs for npm dependency errors.

**App starts then exits**
- Check that `NODE_ENV=production` and `STORAGE_MODE=mysql` are set on the web service.
- Check that `MYSQL_URL` is a reference to the MySQL service's `MYSQL_URL` variable.

**Website opens but API says database unavailable**
- Check both services are deployed.
- Confirm the web service references the MySQL service in the same Railway project.
- Check the deployment logs.

**Demo login fails**
- Open `/api/health` first.
- If the database was previously initialized with a different seed, the app will not overwrite its existing users. For a fresh demo, use a new empty MySQL service/database rather than deleting data from a database you need.

## 10. Notes about data storage

The existing application data model is preserved. MySQL stores the application's account, profile, facility, sensor, ticket, activity-log and system-setting collections in separate tables. Each record's full application object is retained in a MySQL JSON `payload` column, with selected fields indexed for lookup. This is a database-backed migration of the current project, not a complete redesign into fully normalized relational tables.
