import { Router } from 'express';
import * as auditController from '../controllers/audit.controller.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getAuditLogSchema, listAuditLogsSchema } from '../validators/audit.validator.js';

const router = Router();

router.use(authenticate, requirePermissions('audit:read'));

router.get('/', validate(listAuditLogsSchema), auditController.list);
router.get('/:id', validate(getAuditLogSchema), auditController.getById);

export default router;
