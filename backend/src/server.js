import http from 'node:http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { disconnectPrisma, prisma } from './config/prisma.js';
import { createApp } from './app.js';

const app = createApp({ db: prisma });
const server = http.createServer(app);

async function start() {
  server.listen(env.PORT, () => {
    logger.info(`${env.APP_NAME} API listening`, {
      port: env.PORT,
      env: env.NODE_ENV,
      prefix: env.API_PREFIX,
    });
  });
}

let isShuttingDown = false;
async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info(`Received ${signal}, shutting down gracefully...`);

  server.close(async () => {
    try {
      await disconnectPrisma();
      logger.info('Database disconnected. Exiting.');
      process.exit(0);
    } catch (err) {
      logger.error('Error during shutdown', { message: err?.message });
      process.exit(1);
    }
  });

  // Force exit after 10 seconds if connections refuse to close
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
  });
});

start().catch((err) => {
  logger.error('Failed to start server', { message: err?.message });
  process.exit(1);
});
