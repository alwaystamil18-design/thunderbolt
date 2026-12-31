import { env } from './env.js';    

const LEVEL_ORDER = { debug: 10, info: 20, warn: 30, error: 40 };
const threshold = LEVEL_ORDER[env.LOG_LEVEL] ?? LEVEL_ORDER.info;

function write(level, message, meta) {
  if (LEVEL_ORDER[level] < threshold) return;
  if (env.isTest && level !== 'error') return;

  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    ...(meta !== undefined ? { meta } : {}),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug: (message, meta) => write('debug', message, meta),
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta),
};
