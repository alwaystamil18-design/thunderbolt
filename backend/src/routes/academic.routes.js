import { Router } from 'express';
import { z } from 'zod';
import { createCrudRouter } from '../utils/crudRouter.js';

const router = Router();

router.use(
  '/departments',
  createCrudRouter({
    model: 'department',
    entityType: 'Department',
    publicRead: true,
    writePermission: 'academic:manage',
    orderBy: { code: 'asc' },
    createSchema: z.object({
      code: z.string().trim().min(2).max(20).toUpperCase(),
      name: z.string().trim().min(2).max(150),
      description: z.string().optional().nullable(),
      isActive: z.boolean().optional(),
    }),
  })
);

router.use(
  '/academic-years',
  createCrudRouter({
    model: 'academicYear',
    entityType: 'AcademicYear',
    publicRead: true,
    writePermission: 'academic:manage',
    orderBy: { startDate: 'desc' },
    createSchema: z.object({
      label: z.string().trim().min(4).max(30),
      startDate: z.coerce.date(),
      endDate: z.coerce.date(),
      isCurrent: z.boolean().optional(),
    }),
  })
);

router.use(
  '/courses',
  createCrudRouter({
    model: 'course',
    entityType: 'Course',
    publicRead: true,
    writePermission: 'academic:manage',
    include: { department: { select: { id: true, code: true, name: true } } },
    orderBy: { code: 'asc' },
    createSchema: z.object({
      code: z.string().trim().min(2).max(30).toUpperCase(),
      name: z.string().trim().min(2).max(150),
      degreeType: z.string().trim().min(2).max(50),
      durationYears: z.coerce.number().int().min(1).max(6),
      totalSemesters: z.coerce.number().int().min(1).max(12),
      intakeCapacity: z.coerce.number().int().min(1).max(1000).optional(),
      departmentId: z.string().uuid(),
      isActive: z.boolean().optional(),
    }),
  })
);

router.use(
  '/semesters',
  createCrudRouter({
    model: 'semester',
    entityType: 'Semester',
    publicRead: true,
    writePermission: 'academic:manage',
    include: { course: { select: { id: true, code: true, name: true } } },
    orderBy: { number: 'asc' },
  })
);

router.use(
  '/sections',
  createCrudRouter({
    model: 'section',
    entityType: 'Section',
    readPermission: 'academic:read',
    writePermission: 'academic:manage',
    include: { semester: { select: { id: true, number: true, label: true, courseId: true } } },
    orderBy: { name: 'asc' },
  })
);

router.use(
  '/subjects',
  createCrudRouter({
    model: 'subject',
    entityType: 'Subject',
    publicRead: true,
    writePermission: 'academic:manage',
    include: { course: { select: { id: true, code: true, name: true } } },
    orderBy: { code: 'asc' },
  })
);

export default router;
