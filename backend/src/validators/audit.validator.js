import { z } from 'zod';
import { uuidParamSchema } from './users.validator.js';

export const listAuditLogsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    actorId: z.string().uuid().optional(),
    action: z.string().trim().max(100).optional(),
    entityType: z.string().trim().max(80).optional(),
    entityId: z.string().trim().max(100).optional(),
    statusCode: z.coerce.number().int().min(100).max(599).optional(),
    from: z.string().datetime({ offset: true }).optional(),
    to: z.string().datetime({ offset: true }).optional(),
    search: z.string().trim().max(120).optional(),
  }),
};

export const getAuditLogSchema = {
  params: uuidParamSchema,
};
