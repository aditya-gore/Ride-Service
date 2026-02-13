const path = require('path');
const fs = require('fs');

const URI_FILE = path.join(__dirname, '.jest-mongo-uri');

if (process.env.NODE_ENV === 'test' && fs.existsSync(URI_FILE)) {
  const baseUri = fs.readFileSync(URI_FILE, 'utf8').trim();
  process.env.MONGODB_URI = baseUri;
}
