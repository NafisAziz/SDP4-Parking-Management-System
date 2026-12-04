const fs = require('fs');
const path = require('path');

const SEED_DIR = path.join(__dirname, 'database', 'seed-data');
const LOCAL_DATA_DIR = path.join(__dirname, 'local-data');

const COLLECTIONS = {
  accounts: {
    kind: 'object',
    file: 'accounts.json',
    table: 'sdp4_users',
    keyColumn: 'email',
    select: 'SELECT email AS doc_key, payload FROM sdp4_users ORDER BY email',
    insert: 'INSERT INTO sdp4_users (email, role, display_name, password_salt, password_hash, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => [
      key, value.role || 'USER', value.name || '', value.passwordSalt || null,
      value.passwordHash || null, JSON.stringify(value)
    ])
  },
  profiles: {
    kind: 'object',
    file: 'profiles.json',
    table: 'sdp4_profiles',
    keyColumn: 'email',
    select: 'SELECT email AS doc_key, payload FROM sdp4_profiles ORDER BY email',
    insert: 'INSERT INTO sdp4_profiles (email, role, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => [key, value.role || 'USER', JSON.stringify(value)])
  },
  facility: {
    kind: 'singleton',
    file: 'facility.json',
    table: 'sdp4_facility_config',
    keyColumn: 'config_key',
    select: "SELECT config_key AS doc_key, payload FROM sdp4_facility_config WHERE config_key = 'main'",
    insert: 'INSERT INTO sdp4_facility_config (config_key, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => [key, JSON.stringify(value)])
  },
  sensors: {
    kind: 'list',
    file: 'sensors.json',
    table: 'sdp4_sensors',
    keyColumn: 'sensor_id',
    select: 'SELECT sensor_id AS doc_key, payload FROM sdp4_sensors ORDER BY sensor_id',
    insert: 'INSERT INTO sdp4_sensors (sensor_id, status, admin_closed, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => [
      key, value.status || 'FUNCTIONING', value.adminClosed ? 1 : 0, JSON.stringify(value)
    ])
  },
  tickets: {
    kind: 'list',
    file: 'tickets.json',
    table: 'sdp4_tickets',
    keyColumn: 'ticket_id',
    select: 'SELECT ticket_id AS doc_key, payload FROM sdp4_tickets ORDER BY ticket_id',
    insert: 'INSERT INTO sdp4_tickets (ticket_id, owner_email, status, assigned_slot, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => [
      key, value.ownerEmail || null, value.status || 'READY', value.assignedSlot || null, JSON.stringify(value)
    ])
  },
  logs: {
    kind: 'list',
    file: 'logs.json',
    table: 'sdp4_activity_logs',
    keyColumn: 'log_id',
    select: 'SELECT log_id AS doc_key, payload FROM sdp4_activity_logs ORDER BY log_id',
    insert: 'INSERT INTO sdp4_activity_logs (log_id, channel, event_time, message, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => {
      const parsed = value.timestamp ? new Date(value.timestamp) : new Date();
      const eventTime = Number.isNaN(parsed.getTime())
        ? new Date()
        : parsed.toISOString().slice(0, 23).replace('T', ' ');
      return [Number(key), value.channel || 'SYSTEM', eventTime, String(value.message || ''), JSON.stringify(value)];
    })
  },
  settings: {
    kind: 'singleton',
    file: 'system-settings.json',
    table: 'sdp4_system_settings',
    keyColumn: 'setting_key',
    select: "SELECT setting_key AS doc_key, payload FROM sdp4_system_settings WHERE setting_key = 'main'",
    insert: 'INSERT INTO sdp4_system_settings (setting_key, payload) VALUES ?',
    rows: entries => entries.map(([key, value]) => [key, JSON.stringify(value)])
  }
};

const CREATE_TABLES_SQL = [
  `CREATE TABLE IF NOT EXISTS sdp4_storage_meta (
    collection_name VARCHAR(40) PRIMARY KEY,
    initialized_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_users (
    email VARCHAR(254) PRIMARY KEY,
    role VARCHAR(16) NOT NULL DEFAULT 'USER',
    display_name VARCHAR(80) NOT NULL DEFAULT '',
    password_salt CHAR(32) NULL,
    password_hash CHAR(128) NULL,
    payload JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sdp4_users_role (role)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_profiles (
    email VARCHAR(254) PRIMARY KEY,
    role VARCHAR(16) NOT NULL DEFAULT 'USER',
    payload JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sdp4_profiles_role (role)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_facility_config (
    config_key VARCHAR(32) PRIMARY KEY,
    payload JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_sensors (
    sensor_id VARCHAR(24) PRIMARY KEY,
    status VARCHAR(32) NOT NULL DEFAULT 'FUNCTIONING',
    admin_closed BOOLEAN NOT NULL DEFAULT FALSE,
    payload JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sdp4_sensors_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_tickets (
    ticket_id VARCHAR(20) PRIMARY KEY,
    owner_email VARCHAR(254) NULL,
    status VARCHAR(24) NOT NULL,
    assigned_slot VARCHAR(24) NULL,
    payload JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sdp4_tickets_owner (owner_email),
    INDEX idx_sdp4_tickets_status (status),
    INDEX idx_sdp4_tickets_slot (assigned_slot)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_activity_logs (
    log_id BIGINT UNSIGNED PRIMARY KEY,
    channel VARCHAR(32) NOT NULL,
    event_time DATETIME(3) NOT NULL,
    message TEXT NOT NULL,
    payload JSON NOT NULL,
    INDEX idx_sdp4_logs_time (event_time),
    INDEX idx_sdp4_logs_channel (channel)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sdp4_system_settings (
    setting_key VARCHAR(32) PRIMARY KEY,
    payload JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
];

const cache = new Map();
const pendingWrites = new Set();
const writeQueues = new Map();
let pool = null;
let storageMode = 'json';
let initialized = false;

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function parsePayload(value) {
  if (value && typeof value === 'object' && !Buffer.isBuffer(value)) return value;
  return JSON.parse(String(value));
}

function entriesFromSeed(name, value) {
  const descriptor = COLLECTIONS[name];
  if (descriptor.kind === 'singleton') return value ? [['main', value]] : [];
  if (descriptor.kind === 'object') return Object.entries(value || {});
  return (Array.isArray(value) ? value : []).map(item => [String(item[descriptor.keyField || (
    name === 'tickets' ? 'ticketId' : name === 'sensors' ? 'id' : 'id'
  )]), item]);
}

function readSeed(name) {
  const descriptor = COLLECTIONS[name];
  const seedPath = path.join(SEED_DIR, descriptor.file);
  if (!fs.existsSync(seedPath)) {
    if (descriptor.kind === 'list') return [];
    if (descriptor.kind === 'singleton') return {};
    return {};
  }
  return JSON.parse(fs.readFileSync(seedPath, 'utf8'));
}

function readLocal(name) {
  const descriptor = COLLECTIONS[name];
  const filePath = path.join(LOCAL_DATA_DIR, descriptor.file);
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(readSeed(name), null, 2) + '\n');
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeLocal(name, entries) {
  const descriptor = COLLECTIONS[name];
  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  let value;
  if (descriptor.kind === 'singleton') value = entries.length ? entries[0][1] : {};
  else if (descriptor.kind === 'object') value = Object.fromEntries(entries);
  else value = entries.map(([, item]) => item);
  const filePath = path.join(LOCAL_DATA_DIR, descriptor.file);
  const tempPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(value, null, 2) + '\n');
  fs.renameSync(tempPath, filePath);
}

function rowsToEntries(rows) {
  return rows.map(row => [String(row.doc_key), parsePayload(row.payload)]);
}

async function persistMysqlCollection(name, entries) {
  const descriptor = COLLECTIONS[name];
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(`DELETE FROM ${descriptor.table}`);
    if (entries.length) {
      const rows = descriptor.rows(entries);
      await connection.query(`${descriptor.insert} ON DUPLICATE KEY UPDATE payload = VALUES(payload)`, [rows]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function setCache(name, entries) {
  cache.set(name, new Map(entries.map(([key, value]) => [String(key), clone(value)])));
}

async function loadMysqlCollection(name) {
  const descriptor = COLLECTIONS[name];
  const [rows] = await pool.query(descriptor.select);
  return rowsToEntries(rows);
}

async function seedMysqlCollection(name) {
  const seedValue = readSeed(name);
  const entries = entriesFromSeed(name, seedValue);
  await persistMysqlCollection(name, entries);
  await pool.execute(
    'INSERT INTO sdp4_storage_meta (collection_name) VALUES (?)',
    [name]
  );
  return entries;
}

async function initializeMysql() {
  const { createDatabasePool } = require('./db');
  pool = createDatabasePool();
  await pool.query('SELECT 1');
  for (const statement of CREATE_TABLES_SQL) {
    await pool.query(statement);
  }

  for (const name of Object.keys(COLLECTIONS)) {
    const [markers] = await pool.execute(
      'SELECT collection_name FROM sdp4_storage_meta WHERE collection_name = ?',
      [name]
    );
    const entries = markers.length
      ? await loadMysqlCollection(name)
      : await seedMysqlCollection(name);
    setCache(name, entries);
  }
}

function initializeJson() {
  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  for (const name of Object.keys(COLLECTIONS)) {
    const value = readLocal(name);
    setCache(name, entriesFromSeed(name, value));
  }
}

async function initStorage() {
  if (initialized) return;
  const requestedMode = (process.env.STORAGE_MODE || '').trim().toLowerCase();
  const hasDatabaseConfig = Boolean(
    process.env.MYSQL_URL || process.env.DATABASE_URL || process.env.MYSQL_PUBLIC_URL ||
    (process.env.MYSQLHOST && process.env.MYSQLUSER && process.env.MYSQLDATABASE)
  );
  storageMode = requestedMode || (process.env.NODE_ENV === 'production' || hasDatabaseConfig ? 'mysql' : 'json');

  if (process.env.NODE_ENV === 'production' && storageMode !== 'mysql') {
    throw new Error('Production mode requires STORAGE_MODE=mysql. Refusing to use temporary local JSON storage.');
  }

  if (storageMode === 'mysql') {
    await initializeMysql();
    console.log('[DB] Connected to Railway MySQL. Tables checked and seed data loaded if needed.');
  } else if (storageMode === 'json') {
    initializeJson();
    console.warn('[DB] Running in local JSON mode. Set STORAGE_MODE=mysql and MYSQL_PUBLIC_URL to use Railway MySQL.');
  } else {
    throw new Error(`Unknown STORAGE_MODE "${storageMode}". Use "mysql" or "json".`);
  }

  initialized = true;
}

function getList(name) {
  const values = cache.get(name);
  if (!values) throw new Error(`Storage collection "${name}" has not been initialized.`);
  return [...values.values()].map(clone);
}

function getObject(name) {
  const values = cache.get(name);
  if (!values) throw new Error(`Storage collection "${name}" has not been initialized.`);
  return Object.fromEntries([...values.entries()].map(([key, value]) => [key, clone(value)]));
}

function getSingleton(name) {
  const values = cache.get(name);
  if (!values) throw new Error(`Storage collection "${name}" has not been initialized.`);
  const first = values.values().next();
  return first.done ? null : clone(first.value);
}

function enqueueWrite(name, entries) {
  const snapshot = entries.map(([key, value]) => [String(key), clone(value)]);
  setCache(name, snapshot);

  const previous = writeQueues.get(name) || Promise.resolve();
  const current = previous.catch(() => {}).then(async () => {
    if (storageMode === 'mysql') {
      await persistMysqlCollection(name, snapshot);
    } else {
      writeLocal(name, snapshot);
    }
  });
  writeQueues.set(name, current);
  pendingWrites.add(current);
  return current;
}

function replaceList(name, list) {
  const descriptor = COLLECTIONS[name];
  if (!descriptor || descriptor.kind !== 'list') {
    throw new Error(`"${name}" is not a list collection.`);
  }
  const keyField = name === 'tickets' ? 'ticketId' : 'id';
  const entries = (Array.isArray(list) ? list : []).map(item => [String(item[keyField]), item]);
  return enqueueWrite(name, entries);
}

function replaceObject(name, object) {
  const descriptor = COLLECTIONS[name];
  if (!descriptor || descriptor.kind !== 'object') {
    throw new Error(`"${name}" is not an object collection.`);
  }
  return enqueueWrite(name, Object.entries(object || {}));
}

function replaceSingleton(name, value) {
  const descriptor = COLLECTIONS[name];
  if (!descriptor || descriptor.kind !== 'singleton') {
    throw new Error(`"${name}" is not a singleton collection.`);
  }
  return enqueueWrite(name, value ? [['main', value]] : []);
}

async function flush() {
  const writes = [...pendingWrites];
  if (!writes.length) return;
  const results = await Promise.allSettled(writes);
  writes.forEach(write => pendingWrites.delete(write));
  const failedWrite = results.find(result => result.status === 'rejected');
  if (failedWrite) throw failedWrite.reason;
}

async function close() {
  await flush();
  if (pool) await pool.end();
}

async function checkConnection() {
  if (storageMode !== 'mysql' || !pool) return { ok: false, mode: storageMode };
  await pool.query('SELECT 1');
  return { ok: true, mode: storageMode };
}

function getMode() {
  return storageMode;
}

module.exports = {
  initStorage,
  getList,
  getObject,
  getSingleton,
  replaceList,
  replaceObject,
  replaceSingleton,
  flush,
  close,
  checkConnection,
  getMode
};
