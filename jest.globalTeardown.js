const path = require('path');
const fs = require('fs');

const URI_FILE = path.join(__dirname, '.jest-mongo-uri');

module.exports = async function globalTeardown() {
  if (global.__MONGO_MEMORY_SERVER__) {
    await global.__MONGO_MEMORY_SERVER__.stop();
  }
  try {
    fs.unlinkSync(URI_FILE);
  } catch (_) {}
};
