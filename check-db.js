require('dotenv').config();

const { createDatabasePool } = require('./db');

async function main() {
  const pool = createDatabasePool();
  try {
    const [rows] = await pool.query('SELECT VERSION() AS mysql_version, DATABASE() AS database_name');
    console.log('Railway MySQL connection: OK');
    console.log('MySQL version:', rows[0].mysql_version);
    console.log('Database:', rows[0].database_name);

    const [tables] = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = DATABASE()
       AND table_name LIKE 'sdp4_%'
       ORDER BY table_name`
    );
    console.log('SDP4 tables:', tables.map(row => row.TABLE_NAME || row.table_name).join(', ') || '(not created yet)');
  } finally {
    await pool.end();
  }
}

main().catch(error => {
  console.error('Could not connect to Railway MySQL.');
  console.error(error.message);
  process.exit(1);
});
