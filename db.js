function parseConnectionUrl(rawUrl, source = 'url') {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('MySQL connection URL is not valid.');
  }

  if (!['mysql:', 'mariadb:'].includes(parsed.protocol)) {
    throw new Error('MySQL connection URL must start with mysql:// or mariadb://.');
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  if (!parsed.hostname || !parsed.username || !database) {
    throw new Error('MySQL URL must include host, username, password, and database name.');
  }

  const sslSetting = String(process.env.DB_SSL || '').trim().toLowerCase();
  let ssl;
  if (sslSetting === 'true' || (sslSetting !== 'false' && source === 'public')) {
    // Railway's public TCP proxy may not provide a CA chain trusted by every local OS.
    // For Railway-to-Railway private networking, leave TLS disabled unless explicitly requested.
    ssl = { rejectUnauthorized: false };
  }

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 5),
    queueLimit: 0,
    connectTimeout: 15000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    charset: 'utf8mb4',
    timezone: 'Z',
    ...(ssl ? { ssl } : {})
  };
}

function getDatabaseConfig() {
  // Railway app services should use MYSQL_URL (private networking).
  if (process.env.MYSQL_URL) {
    return parseConnectionUrl(process.env.MYSQL_URL, 'private');
  }
  if (process.env.DATABASE_URL) {
    return parseConnectionUrl(process.env.DATABASE_URL, 'private');
  }
  // Local development can use MYSQL_PUBLIC_URL from Railway's TCP Proxy.
  if (process.env.MYSQL_PUBLIC_URL) {
    return parseConnectionUrl(process.env.MYSQL_PUBLIC_URL, 'public');
  }

  // Also support Railway's individual service-reference variables.
  const { MYSQLHOST, MYSQLPORT, MYSQLUSER, MYSQLPASSWORD, MYSQLDATABASE } = process.env;
  if (MYSQLHOST && MYSQLUSER && MYSQLDATABASE) {
    return {
      host: MYSQLHOST,
      port: Number(MYSQLPORT || 3306),
      user: MYSQLUSER,
      password: MYSQLPASSWORD || '',
      database: MYSQLDATABASE,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 5),
      queueLimit: 0,
      connectTimeout: 15000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
      charset: 'utf8mb4',
      timezone: 'Z'
    };
  }

  throw new Error(
    'MySQL settings are missing. On Railway, add MYSQL_URL as a reference to your MySQL service. For local testing, set MYSQL_PUBLIC_URL.'
  );
}

function createDatabasePool() {
  const mysql = require('mysql2/promise');
  return mysql.createPool(getDatabaseConfig());
}

module.exports = { createDatabasePool, parseConnectionUrl, getDatabaseConfig };
