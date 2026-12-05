function parseConnectionUrl(rawUrl, source = 'private') {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('The MySQL connection URL is not valid.');
  }

  if (!['mysql:', 'mariadb:'].includes(parsed.protocol)) {
    throw new Error('The database URL must start with mysql:// or mariadb://.');
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  if (!parsed.hostname || !parsed.username || !database) {
    throw new Error('The MySQL URL must include a host, username, and database name.');
  }

  const sslSetting = String(process.env.DB_SSL || '').trim().toLowerCase();
  let ssl;
  if (sslSetting === 'true' || (sslSetting !== 'false' && source === 'public')) {
    // The Railway public TCP proxy may not expose a certificate chain trusted by every client.
    ssl = { rejectUnauthorized: false };
  }

  const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 5);
  if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 20) {
    throw new Error('DB_CONNECTION_LIMIT must be an integer between 1 and 20.');
  }

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password || ''),
    database,
    waitForConnections: true,
    connectionLimit,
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
  // Railway private service-to-service connection (preferred on Railway).
  if (process.env.MYSQL_URL) {
    return parseConnectionUrl(process.env.MYSQL_URL, 'private');
  }
  if (process.env.DATABASE_URL) {
    return parseConnectionUrl(process.env.DATABASE_URL, 'private');
  }
  // Use only when connecting from outside Railway through its TCP proxy.
  if (process.env.MYSQL_PUBLIC_URL) {
    return parseConnectionUrl(process.env.MYSQL_PUBLIC_URL, 'public');
  }

  // Railway also exposes these individual MySQL variables to linked services.
  const railwayValues = ['MYSQLHOST', 'MYSQLPORT', 'MYSQLUSER', 'MYSQLPASSWORD', 'MYSQLDATABASE'];
  const hasRailwayValues = railwayValues.some(name => Boolean(process.env[name]));
  if (hasRailwayValues) {
    const { MYSQLHOST, MYSQLPORT, MYSQLUSER, MYSQLPASSWORD, MYSQLDATABASE } = process.env;
    if (!MYSQLHOST || !MYSQLUSER || !MYSQLDATABASE) {
      throw new Error('Railway MySQL variables are incomplete. Check MYSQLHOST, MYSQLUSER, and MYSQLDATABASE.');
    }
    const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 5);
    if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 20) {
      throw new Error('DB_CONNECTION_LIMIT must be an integer between 1 and 20.');
    }
    const sslSetting = String(process.env.DB_SSL || '').trim().toLowerCase();
    return {
      host: MYSQLHOST,
      port: Number(MYSQLPORT || 3306),
      user: MYSQLUSER,
      password: MYSQLPASSWORD || '',
      database: MYSQLDATABASE,
      waitForConnections: true,
      connectionLimit,
      queueLimit: 0,
      connectTimeout: 15000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
      charset: 'utf8mb4',
      timezone: 'Z',
      ...(sslSetting === 'true' ? { ssl: { rejectUnauthorized: false } } : {})
    };
  }

  // Backward compatibility with the original TiDB configuration.
  const legacyNames = ['DB_HOST', 'DB_USERNAME', 'DB_PASSWORD', 'DB_DATABASE'];
  const hasLegacyValues = legacyNames.some(name => Boolean(process.env[name]));
  if (hasLegacyValues) {
    const missing = legacyNames.filter(name => !process.env[name]);
    if (missing.length) {
      throw new Error(`Database configuration is incomplete. Missing: ${missing.join(', ')}.`);
    }

    const port = Number(process.env.DB_PORT || 4000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('DB_PORT must be a valid TCP port.');
    }
    const sslSetting = String(process.env.DB_SSL || '').trim().toLowerCase();
    const ssl = sslSetting === 'false' ? undefined : { rejectUnauthorized: true };
    const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 5);
    if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 20) {
      throw new Error('DB_CONNECTION_LIMIT must be an integer between 1 and 20.');
    }

    return {
      host: process.env.DB_HOST,
      port,
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      waitForConnections: true,
      connectionLimit,
      queueLimit: 0,
      connectTimeout: 15000,
      charset: 'utf8mb4',
      timezone: 'Z',
      ...(ssl ? { ssl } : {})
    };
  }

  return null;
}

function createDatabasePool() {
  const mysql = require('mysql2/promise');
  const config = getDatabaseConfig();
  if (!config) throw new Error('No MySQL database configuration was found.');
  return mysql.createPool(config);
}

module.exports = { createDatabasePool, getDatabaseConfig, parseConnectionUrl };
