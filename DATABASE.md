# Database setup (Railway MySQL / TiDB)

## Railway MySQL setup

The server supports Railway's native MySQL connection variables. For Railway hosting, add a MySQL service in the same Railway project and set these variables on the **web app service**:

- `NODE_ENV=production`
- `STORAGE_MODE=mysql`
- `MYSQL_URL` as a Railway reference to the MySQL service's `MYSQL_URL` (for example `${{MySQL.MYSQL_URL}}`)
- `DB_SSL=false`
- `DB_CONNECTION_LIMIT=5`

Do not hard-code the database password and do not set `PORT`; Railway provides it. The app also supports Railway's individual `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, and `MYSQLDATABASE` variables, as well as `DATABASE_URL` and `MYSQL_PUBLIC_URL`. Prefer private `MYSQL_URL` for services in the same Railway project.

The first successful MySQL startup creates the relational tables and imports the JSON records in `database/` once. After the import marker is saved, MySQL is the source of truth; later app changes are not written back to the JSON migration files in `database/`. Production mode refuses to silently fall back to local JSON storage if the MySQL connection is missing, because Railway's local filesystem is not the application's persistent database.

## Original TiDB configuration

Existing TiDB users can continue to set `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_DATABASE`. TLS certificate verification is enabled by default for these legacy settings. Set `DB_SSL=false` only if the provider explicitly requires it.

## Local development

For local development, copy `.env.example` to `.env`. That example explicitly selects local JSON mode, which keeps local development possible without a database service. Do not use local JSON mode for Railway production hosting.

## Private data and migration files

The JSON files in `database/` (`accounts.json`, `profiles.json`, `tickets.json`, `facility.json`, `sensors.json`, `logs.json`, and `system-settings.json`) are the one-time legacy import source. They can contain personal information and salted password hashes. Keep the GitHub repository private unless those records have first been removed or anonymized. Never commit `.env` or database credentials.


The original version of this application used TiDB Cloud through the MySQL-compatible `mysql2` driver. Railway MySQL is now supported through the connection settings above. For a legacy TiDB deployment, copy `.env.example` to `.env`, switch to `STORAGE_MODE=mysql`, and fill in `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_DATABASE` from TiDB Cloud. Keep `.env` private; it is ignored by Git and blocked by the static file server.

Run `npm install` and then `npm start`. The server creates the relational tables if needed and performs a one-time import of local JSON records on the first startup. The import includes account/profile fields and tickets, so only use data you are authorized to store in the selected SQL database.

The JSON files are left untouched as local backups. After import, the selected SQL database is the source of truth; later application changes are not written back to those files. The import markers prevent re-importing on later startups. If source or target tables contain data without the corresponding marker, startup stops rather than overwriting or merging records automatically.

## Relational tables

The app uses `users`, `admins`, `vehicles`, `bookings`, `parking`, `payments`,
`ev_booking_lives`, `ev_booking_life_purchases`, `Facility_Information`,
`system_logs`, and `sensors`. `Facility_Information`
groups configured bays by deck level, zone, and bay type, with a bay count and
the individual bay IDs/names needed by QR scans and reservations. `system_logs`
stores application event logs. `parking_locks`, `parking_migrations`, and
`parking_system_settings` remain separate operational tables. Bookings, parking
records, and payments are linked to their owner; the parking/payment rows also
reference a booking so history stays attached to the correct visit.

The supplied fields are represented directly: `users` has the `user_*` identity
fields; `admins` has the admin identity and facility/contact fields; `vehicles`
references `users.user_id`; `bookings` references the user and vehicle;
`parking` and `payments` reference both the user and booking. Facility layout
records are grouped in `Facility_Information` by level, zone, and bay type.
`number_of_bays` stores each group's count, while `bays` preserves individual
bay IDs and names. `bookings` stores booking and vehicle details;
`parking` is the single source for parking status, slot assignment, reservation
holds, entry/exit timestamps, duration, and fare. Payment provider, method, and
status remain in `payments`. Sensor-to-slot association is checked by the
application against the facility slot records. Legacy `Standard` bay types are
migrated to `Sedan` on startup, and new bays can no longer be created as
`Standard`.

New driver registrations are stored with `users.user_approval_status = 'PENDING'`
and cannot sign in until an administrator approves them. Existing users are
migrated as `APPROVED`. Deactivation sets the status to `DEACTIVATED` rather than
deleting the user, preserving bookings, parking, and payment history. The
administrator account list exposes driver profile details but omits vehicle
license plates.

Permanent account deletion removes the user's profile, vehicles, EV booking
state and life-purchase records, bookings, parking rows, and payments in a
transaction. It also removes matching entries from the local `database/accounts.json`,
`database/profiles.json`, and `database/tickets.json` migration backups. General `system_logs` and
`database/logs.json` are retained for audit; a user with an unfinished pass must be
checked out before deletion.

EV early-booking preferences are stored on the driver's primary vehicle in
`vehicles.ev_early_booking_enabled`. `parking.is_early_booking` and
`parking.early_booking_minutes` identify an active pre-arrival charging-bay hold;
`parking.early_booking_status` records whether the hold is active, arrived, or missed.
`ev_booking_lives` stores each driver's remaining monthly lives; missed booking
windows release the bay and consume one life, and the count resets to three on
the first booking-status read of a new UTC calendar month. Successful arrival
does not consume a life. A missed early-booking window also starts a five-minute
cooldown, stored in `ev_booking_lives.cooldown_until`, before the driver can
make another EV early booking. When all three lives are used, an EV driver can
restore the balance to three for ৳100 using a card or mobile financial service.
`ev_booking_life_purchases` records each top-up separately from parking-ticket
payments. This checkout is demo-only: no real funds or card/wallet details are
collected. A top-up does not clear an active booking cooldown.

The admin revenue report sums only positive-amount rows marked `PAID` in
`payments` and `ev_booking_life_purchases`; unpaid parking sessions and zero-fare
visits are excluded. It separates parking revenue from Reserve Subscription(EV)
payments and charts the last 12 months. These totals represent the demo ledger, not real
collected funds.

Facility bay types keep vehicle sizes distinct. `Sedan/SUV` and
`EV Sedan/SUV` bays accept both EV sedan and EV SUV classes.
EV vehicle-specific bays support early booking. `EV Motorcycle` bays accept
only EV motorcycles; EV motorcycles may also use `Motorcycle` bays, while
regular motorcycles are restricted to `Motorcycle` bays.

The old `parking_levels`, `parking_zones`, and `parking_slots` data is grouped
into `Facility_Information`; old event rows move into `system_logs`. The
`parking_locks`, `parking_migrations`, and `parking_system_settings` tables
remain separate because they support concurrency, safe upgrades, and application
settings. The generic `parking_tickets`, `parking_profiles`, `parking_accounts`,
`parking_facility`, and `parking_sensors` tables are temporary JSON-import
tables. On upgrade, the old plural `parkings` table and `parking_bay_claims`
are consolidated into `parking`; duplicate parking columns on `bookings` are
removed after their data is copied. Local JSON files remain untouched as backups.

Passwords are stored as salted password hashes, never as plaintext. Driver
profiles store the selected vehicle manufacturer in `vehicles.vehicle_manufacturer`;
the schema upgrade adds this nullable column, so existing vehicles remain
unchanged until their manufacturer is supplied. Event times use `DATETIME(3)`
in the database; the API continues returning ISO timestamps.
