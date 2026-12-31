import { prisma as defaultPrisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as auditService from '../services/audit.service.js';

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await auditService.listAuditLogs(getDb(req), req.query);
  return sendSuccess(res, items, 200, meta);
});

export const getById = asyncHandler(async (req, res) => {
  const entry = await auditService.getAuditLogById(getDb(req), req.params.id);
  return sendSuccess(res, entry);
});
