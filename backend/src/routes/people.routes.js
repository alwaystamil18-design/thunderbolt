import { Router } from 'express';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { createCrudRouter } from '../utils/crudRouter.js';

const router = Router();
const getDb = (req) => req.app?.locals?.db || defaultPrisma;

router.use(
  '/students',
  createCrudRouter({
    model: 'student',
    entityType: 'Student',
    readPermission: 'students:read',
    writePermission: 'students:manage',
    include: {
      user: { select: { id: true, email: true, fullName: true, phone: true } },
      course: { select: { id: true, code: true, name: true } },
      section: { select: { id: true, name: true } },
    },
  })
);

router.use(
  '/faculty',
  createCrudRouter({
    model: 'faculty',
    entityType: 'Faculty',
    readPermission: 'faculty:read',
    writePermission: 'faculty:manage',
    include: {
      user: { select: { id: true, email: true, fullName: true, phone: true } },
      department: { select: { id: true, code: true, name: true } },
    },
  })
);

router.use(
  '/staff',
  createCrudRouter({
    model: 'staff',
    entityType: 'Staff',
    readPermission: 'faculty:read',
    writePermission: 'faculty:manage',
    include: { user: { select: { id: true, email: true, fullName: true } } },
  })
);

router.use(
  '/parents',
  createCrudRouter({
    model: 'parent',
    entityType: 'Parent',
    readPermission: 'students:read',
    writePermission: 'students:manage',
    include: { user: { select: { id: true, email: true, fullName: true } } },
  })
);

router.use(
  '/timetables',
  createCrudRouter({
    model: 'timetable',
    entityType: 'Timetable',
    readPermission: 'timetable:read',
    writePermission: 'timetable:manage',
    orderBy: { dayOfWeek: 'asc' },
    include: {
      section: true,
      subject: true,
      faculty: { include: { user: { select: { fullName: true } } } },
    },
  })
);

router.use(
  '/attendance',
  createCrudRouter({
    model: 'attendance',
    entityType: 'Attendance',
    readPermission: 'attendance:read',
    writePermission: 'attendance:mark',
    orderBy: { date: 'desc' },
    include: { student: true, timetable: true },
  })
);

// Bulk mark attendance for a timetable session
router.post(
  '/attendance/bulk',
  authenticate,
  requirePermissions('attendance:mark'),
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const { timetableId, date, records = [] } = req.body;
    const targetDate = new Date(date);

    const results = await db.$transaction(
      records.map((rec) =>
        db.attendance.upsert({
          where: {
            timetableId_studentId_date: {
              timetableId,
              studentId: rec.studentId,
              date: targetDate,
            },
          },
          update: { status: rec.status, remarks: rec.remarks ?? null },
          create: {
            timetableId,
            studentId: rec.studentId,
            date: targetDate,
            status: rec.status,
            remarks: rec.remarks ?? null,
          },
        })
      )
    );
    return sendSuccess(res, { count: results.length, records: results }, 201);
  })
);

export default router;
