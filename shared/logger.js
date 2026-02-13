/**
 * Simple structured logger. In production you could replace with Pino/Winston.
 * Keeps dependencies minimal for the shared package.
 */

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const level = (process.env.LOG_LEVEL || 'info').toLowerCase();
const currentLevel = LOG_LEVELS[level] ?? LOG_LEVELS.info;

function log(levelName, message, meta = {}) {
  if (LOG_LEVELS[levelName] < currentLevel) return;
  const entry = {
    time: new Date().toISOString(),
    level: levelName,
    message,
    ...(Object.keys(meta).length ? { meta } : {}),
  };
  const out = levelName === 'error' ? process.stderr : process.stdout;
  out.write(JSON.stringify(entry) + '\n');
}

module.exports = {
  debug: (msg, meta) => log('debug', msg, meta),
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
};
