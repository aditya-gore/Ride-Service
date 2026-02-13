const path = require('path');
const fs = require('fs');
const { MongoMemoryServer } = require('mongodb-memory-server');

const URI_FILE = path.join(__dirname, '.jest-mongo-uri');

module.exports = async function globalSetup() {
  const server = await MongoMemoryServer.create();
  const uri = server.getUri();
  const baseUri = uri.endsWith('/') ? uri.slice(0, -1) : uri;
  fs.writeFileSync(URI_FILE, baseUri, 'utf8');
  global.__MONGO_MEMORY_SERVER__ = server;
};
