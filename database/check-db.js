const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const database = require('./database');

async function main() {
  try {
    await database.initializeDatabase({ dataDirectory: __dirname });
    const result = await database.checkDatabase();
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
  } catch (error) {
    console.error('[DATABASE CHECK FAILED]', error.message);
    process.exitCode = 1;
  } finally {
    await database.closeDatabase().catch(() => {});
  }
}

main();
