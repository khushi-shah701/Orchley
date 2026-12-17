const { initDatabase } = require('../db');
const { app } = require('../server');

let dbInitPromise = null;

function ensureDbReady() {
  if (!dbInitPromise) {
    dbInitPromise = initDatabase().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

module.exports = async (req, res) => {
  await ensureDbReady();
  return app(req, res);
};
