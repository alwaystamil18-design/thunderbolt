import { Router } from 'express';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/', (_req, res) => {
  return sendSuccess(res, {
    status: 'ok',
    service: env.APP_NAME,
    stage: 1,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.get('/ready', async (req, res) => {
  const db = req.app?.locals?.db || defaultPrisma;
  try {
    await db.$queryRaw`SELECT 1`;
    return sendSuccess(res, {
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return sendError(res, 503, 'DATABASE_UNAVAILABLE', 'Database connection check failed', undefined, req.id);
  }
});

export default router;
