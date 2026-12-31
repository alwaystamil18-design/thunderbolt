import { Router } from 'express';
import { createCrudRouter } from '../utils/crudRouter.js';

const router = Router();

router.use(
  '/examinations',
  createCrudRouter({
    model: 'examination',
    entityType: 'Examination',
    readPermission: 'exams:read',
    writePermission: 'exams:manage',
    orderBy: { startDate: 'desc' },
    include: { academicYear: true, semester: true },
  })
);

router.use(
  '/marks',
  createCrudRouter({
    model: 'marks',
    entityType: 'Marks',
    readPermission: 'exams:read',
    writePermission: 'exams:manage',
    include: { examination: true, student: true, subject: true },
  })
);

router.use(
  '/results',
  createCrudRouter({
    model: 'result',
    entityType: 'Result',
    readPermission: 'exams:read',
    writePermission: 'exams:manage',
    orderBy: { publishedAt: 'desc' },
    include: { student: true, semester: true },
  })
);

router.use(
  '/certificates',
  createCrudRouter({
    model: 'certificate',
    entityType: 'Certificate',
    readPermission: 'exams:read',
    writePermission: 'exams:manage',
    orderBy: { issuedAt: 'desc' },
    include: { student: true },
  })
);

export default router;
