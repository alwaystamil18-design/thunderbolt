import { Router } from 'express';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();
const getDb = (req) => req.app?.locals?.db || defaultPrisma;

router.use(authenticate, requirePermissions('analytics:read'));

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const [
      users,
      students,
      faculty,
      departments,
      courses,
      applications,
      pendingApplications,
      books,
      placements,
    ] = await Promise.all([
      db.user.count({ where: { deletedAt: null } }),
      db.student.count(),
      db.faculty.count(),
      db.department.count(),
      db.course.count(),
      db.admissionApplication.count(),
      db.admissionApplication.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
      db.libraryBook.count(),
      db.placement.count(),
    ]);

    return sendSuccess(res, {
      users,
      students,
      faculty,
      departments,
      courses,
      admissions: { total: applications, pending: pendingApplications },
      libraryBooks: books,
      activePlacements: placements,
      generatedAt: new Date().toISOString(),
    });
  })
);

// CSV export of audit logs for compliance reporting
router.get(
  '/exports/audit-csv',
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const rows = await db.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { id: true, action: true, entityType: true, entityId: true, statusCode: true, createdAt: true },
    });

    const escapeCsv = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const header = 'id,action,entityType,entityId,statusCode,createdAt';
    const body = rows
      .map((r) => [r.id, r.action, r.entityType, r.entityId, r.statusCode, r.createdAt?.toISOString()].map(escapeCsv).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="audit-logs.csv"');
    return res.status(200).send(`${header}\n${body}\n`);
  })
);

export default router;
