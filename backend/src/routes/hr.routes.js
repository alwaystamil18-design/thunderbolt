import { Router } from 'express';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { createCrudRouter } from '../utils/crudRouter.js';

const router = Router();
const getDb = (req) => req.app?.locals?.db || defaultPrisma;

router.use(
  '/payroll',
  createCrudRouter({
    model: 'payroll',
    entityType: 'Payroll',
    readPermission: 'payroll:manage',
    writePermission: 'payroll:manage',
    include: { faculty: { include: { user: { select: { fullName: true, email: true } } } } },
  })
);

router.use(
  '/leave-requests',
  createCrudRouter({
    model: 'leaveRequest',
    entityType: 'LeaveRequest',
    readPermission: 'profile:read',
    writePermission: 'leave:manage',
    include: { user: { select: { fullName: true, email: true } } },
  })
);

// Notifications scoped to the current authenticated user
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const items = await db.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return sendSuccess(res, items);
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const updated = await db.notification.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    return sendSuccess(res, updated);
  })
);

export default router;
