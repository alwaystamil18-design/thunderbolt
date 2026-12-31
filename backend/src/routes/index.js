import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import { rolesRouter, permissionsRouter } from './roles.routes.js';
import auditRoutes from './audit.routes.js';
import academicRoutes from './academic.routes.js';
import admissionsRoutes from './admissions.routes.js';
import cmsRoutes from './cms.routes.js';
import peopleRoutes from './people.routes.js';
import financeRoutes from './finance.routes.js';
import examsRoutes from './exams.routes.js';
import campusRoutes from './campus.routes.js';
import hrRoutes from './hr.routes.js';
import analyticsRoutes from './analytics.routes.js';

const router = Router();

// Stage 1: Foundation
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/roles', rolesRouter);
router.use('/permissions', permissionsRouter);
router.use('/audit-logs', auditRoutes);

// Stage 2: Academic setup
router.use('/academic', academicRoutes);

// Stage 3: Admissions & enrollment
router.use('/admissions', admissionsRoutes);

// Stage 4: Public website & CMS
router.use('/cms', cmsRoutes);

// Stage 5: Students, faculty, staff, parents, timetable, attendance
router.use('/', peopleRoutes);

// Stage 6: Fees & finance
router.use('/finance', financeRoutes);

// Stage 7: Exams, results, certificates
router.use('/exams', examsRoutes);

// Stage 8: LMS, library, hostel, transport, placement
router.use('/campus', campusRoutes);

// Stage 9: Payroll, leave, notifications, analytics & exports
router.use('/hr', hrRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
