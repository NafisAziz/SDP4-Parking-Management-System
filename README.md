# SDP4 Smart Parking Management System

Latest SDP4 application with a Node.js backend, browser frontend, and Railway MySQL hosting support.

## Run locally

```bash
npm install
cp .env.example .env
npm start
```

Open `http://localhost:3000`. Local development uses the JSON storage files.

## Deploy to Railway

Follow [`RAILWAY-DEPLOY-BANGLA.md`](RAILWAY-DEPLOY-BANGLA.md). The app supports Railway's private `MYSQL_URL` reference, sets up its schema at startup, imports the bundled records from `database/` once, binds to Railway's `PORT`, and provides `/api/health` for the Railway health-check setting.

## Privacy warning

The JSON files inside `database/` are used for the one-time legacy data import and may contain email addresses, contact details, driver-license/NID fields, ticket details, and salted password hashes. Keep the repository private. Never commit `.env` or database credentials.

## Database check

```bash
npm run db:check
```

The `database/` folder contains the MySQL connection layer, database schema/migration logic, local JSON storage engine, database check script, and data files. For full deployment instructions, database settings, and limitations, see `RAILWAY-DEPLOY-BANGLA.md` and `DATABASE.md`.
