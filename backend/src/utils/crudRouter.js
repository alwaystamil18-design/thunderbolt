import { Router } from 'express';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from './asyncHandler.js';
import { AppError } from './errors.js';
import { buildPaginationMeta, getSkipTake } from './pagination.js';
import { sendSuccess } from './response.js';
import { recordAuditLog } from '../services/audit.service.js';

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

/**
 * Builds standard authenticated CRUD endpoints for a Prisma model.
 * Keeps every stage module consistent with pagination, RBAC, and audit logs.
 */
export function createCrudRouter({
  model,
  entityType,
  readPermission = null,
  writePermission,
  publicRead = false,
  include = undefined,
  orderBy = { createdAt: 'desc' },
  createSchema = null,
  updateSchema = null,
}) {
  const router = Router();

  const readGuards = publicRead
    ? []
    : readPermission
      ? [authenticate, requirePermissions(readPermission)]
      : [authenticate];

  const writeGuards = [authenticate, requirePermissions(writePermission)];

  router.get(
    '/',
    ...readGuards,
    asyncHandler(async (req, res) => {
      const db = getDb(req);
      const { page, limit, skip, take } = getSkipTake(req.query);
      const [items, total] = await Promise.all([
        db[model].findMany({ skip, take, orderBy, include }),
        db[model].count(),
      ]);
      return sendSuccess(res, items, 200, buildPaginationMeta({ page, limit, total }));
    })
  );

  router.get(
    '/:id',
    ...readGuards,
    asyncHandler(async (req, res) => {
      const db = getDb(req);
      const item = await db[model].findUnique({ where: { id: req.params.id }, include });
      if (!item) throw AppError.notFound(`${entityType} not found`);
      return sendSuccess(res, item);
    })
  );

  router.post(
    '/',
    ...writeGuards,
    ...(createSchema ? [validate({ body: createSchema })] : []),
    asyncHandler(async (req, res) => {
      const db = getDb(req);
      const item = await db[model].create({ data: req.body, include });
      await recordAuditLog(db, {
        actorId: req.user.id,
        action: `${entityType.toUpperCase()}_CREATE`,
        entityType,
        entityId: item.id,
        req,
        statusCode: 201,
      });
      return sendSuccess(res, item, 201);
    })
  );

  router.patch(
    '/:id',
    ...writeGuards,
    ...(updateSchema ? [validate({ body: updateSchema })] : []),
    asyncHandler(async (req, res) => {
      const db = getDb(req);
      const item = await db[model].update({ where: { id: req.params.id }, data: req.body, include });
      await recordAuditLog(db, {
        actorId: req.user.id,
        action: `${entityType.toUpperCase()}_UPDATE`,
        entityType,
        entityId: item.id,
        req,
        statusCode: 200,
      });
      return sendSuccess(res, item);
    })
  );

  router.delete(
    '/:id',
    ...writeGuards,
    asyncHandler(async (req, res) => {
      const db = getDb(req);
      await db[model].delete({ where: { id: req.params.id } });
      await recordAuditLog(db, {
        actorId: req.user.id,
        action: `${entityType.toUpperCase()}_DELETE`,
        entityType,
        entityId: req.params.id,
        req,
        statusCode: 200,
      });
      return sendSuccess(res, { id: req.params.id, deleted: true });
    })
  );

  return router;
}
