import { logger } from '../config/logger.js';
import { AppError } from '../utils/errors.js';
import { getRequestContext, redactSensitiveData } from '../utils/audit.js';
import { buildPaginationMeta, getSkipTake } from '../utils/pagination.js';

export async function recordAuditLog(db, entry) {
  const {
    actorId = null,
    action,
    entityType,
    entityId = null,
    req = null,
    statusCode = null,
    changes = null,
    metadata = null,
  } = entry;

  const ctx = getRequestContext(req);

  try {
    return await db.auditLog.create({
      data: {
        actorId,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        method: ctx.method ?? null,
        path: ctx.path ?? null,
        statusCode,
        ipAddress: ctx.ipAddress ?? null,
        userAgent: ctx.userAgent ?? null,
        changes: changes !== null ? redactSensitiveData(changes) : undefined,
        metadata: metadata !== null ? redactSensitiveData(metadata) : undefined,
      },
    });
  } catch (err) {
    // Do not break user flows if audit persistence fails; log loudly for investigation.
    logger.error('Failed to persist audit log', {
      action,
      entityType,
      entityId,
      message: err?.message,
    });
    return null;
  }
}

export async function listAuditLogs(db, query) {
  const { page, limit, skip, take } = getSkipTake(query);
  const where = {};

  if (query.actorId) where.actorId = query.actorId;
  if (query.action) where.action = query.action;
  if (query.entityType) where.entityType = query.entityType;
  if (query.entityId) where.entityId = query.entityId;
  if (query.statusCode !== undefined) where.statusCode = query.statusCode;

  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  if (query.search) {
    where.OR = [
      { action: { contains: query.search, mode: 'insensitive' } },
      { entityType: { contains: query.search, mode: 'insensitive' } },
      { path: { contains: query.search, mode: 'insensitive' } },
      { actor: { email: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const [items, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: {
            id: true,
            email: true,
            fullName: true,
            role: { select: { name: true } },
          },
        },
      },
    }),
    db.auditLog.count({ where }),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      actor: item.actor
        ? {
            id: item.actor.id,
            email: item.actor.email,
            fullName: item.actor.fullName,
            role: item.actor.role?.name ?? null,
          }
        : null,
    })),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getAuditLogById(db, id) {
  const item = await db.auditLog.findUnique({
    where: { id },
    include: {
      actor: {
        select: {
          id: true,
          email: true,
          fullName: true,
          role: { select: { name: true } },
        },
      },
    },
  });

  if (!item) {
    throw AppError.notFound('Audit log entry not found');
  }

  return {
    ...item,
    actor: item.actor
      ? {
          id: item.actor.id,
          email: item.actor.email,
          fullName: item.actor.fullName,
          role: item.actor.role?.name ?? null,
        }
      : null,
  };
}
