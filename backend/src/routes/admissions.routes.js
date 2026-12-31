import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { recordAuditLog } from '../services/audit.service.js';

const router = Router();

function getDb(req) {
  return req.app?.locals?.db || defaultPrisma;
}

function isUnder18(dob) {
  if (!dob) return false;
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age < 18;
}

const submitApplicationSchema = z.object({
  academicYearId: z.string().uuid(),
  courseId: z.string().uuid(),
  dateOfBirth: z.coerce.date(),
  gender: z.string().trim().max(20).optional(),
  address: z.string().trim().max(500).optional(),
  previousSchool: z.string().trim().max(200).optional(),
  percentageScore: z.coerce.number().min(0).max(100).optional(),
  parentGuardianName: z.string().trim().max(150).optional(),
  parentGuardianEmail: z.string().trim().email().optional(),
  parentGuardianPhone: z.string().trim().max(30).optional(),
  parentalConsentGiven: z.boolean().optional(),
});

router.use(authenticate);

// Applicant views own applications
router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const items = await db.admissionApplication.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { course: true, academicYear: true, documents: true, enrollment: true },
    });
    return sendSuccess(res, items);
  })
);

// Applicant submits application (enforces DPDP Act 2023 under-18 parental consent)
router.post(
  '/',
  requirePermissions('admissions:apply'),
  validate({ body: submitApplicationSchema }),
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const minor = isUnder18(req.body.dateOfBirth);

    if (minor) {
      if (!req.body.parentalConsentGiven || !req.body.parentGuardianName || !req.body.parentGuardianEmail) {
        throw AppError.badRequest(
          'Applicants under 18 require verifiable parental/guardian consent (DPDP Act 2023): provide parentGuardianName, parentGuardianEmail, and parentalConsentGiven: true.',
          undefined,
          'PARENTAL_CONSENT_REQUIRED'
        );
      }
    }

    const applicationNo = `APP-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const application = await db.admissionApplication.create({
      data: {
        ...req.body,
        applicationNo,
        userId: req.user.id,
        isMinor: minor,
        parentalConsentGiven: Boolean(req.body.parentalConsentGiven),
        status: 'SUBMITTED',
      },
      include: { course: true, academicYear: true },
    });

    await recordAuditLog(db, {
      actorId: req.user.id,
      action: 'ADMISSION_SUBMITTED',
      entityType: 'AdmissionApplication',
      entityId: application.id,
      req,
      statusCode: 201,
      metadata: { applicationNo, isMinor: minor },
    });

    return sendSuccess(res, application, 201);
  })
);

// Admin lists all applications
router.get(
  '/',
  requirePermissions('admissions:read'),
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const items = await db.admissionApplication.findMany({
      where: req.query.status ? { status: req.query.status } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, email: true, fullName: true, phone: true } },
        course: true,
        academicYear: true,
        documents: true,
        enrollment: true,
      },
    });
    return sendSuccess(res, items);
  })
);

// Attach document metadata (Cloudinary / local upload URL)
router.post(
  '/:id/documents',
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const doc = await db.admissionDocument.create({
      data: {
        applicationId: req.params.id,
        docType: req.body.docType || 'DOCUMENT',
        fileName: req.body.fileName,
        fileUrl: req.body.fileUrl,
        mimeType: req.body.mimeType ?? null,
        fileSizeBytes: req.body.fileSizeBytes ?? null,
      },
    });
    return sendSuccess(res, doc, 201);
  })
);

// Admin updates status
router.patch(
  '/:id/status',
  requirePermissions('admissions:manage'),
  validate({
    body: z.object({
      status: z.enum(['UNDER_REVIEW', 'SHORTLISTED', 'APPROVED', 'REJECTED']),
      remarks: z.string().max(1000).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const updated = await db.admissionApplication.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        remarks: req.body.remarks ?? null,
        reviewedAt: new Date(),
      },
    });
    await recordAuditLog(db, {
      actorId: req.user.id,
      action: 'ADMISSION_STATUS_UPDATE',
      entityType: 'AdmissionApplication',
      entityId: updated.id,
      req,
      statusCode: 200,
      metadata: { status: req.body.status },
    });
    return sendSuccess(res, updated);
  })
);

// Admin enrolls an approved applicant -> creates Student + Enrollment
router.post(
  '/:id/enroll',
  requirePermissions('admissions:manage'),
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const appRecord = await db.admissionApplication.findUnique({ where: { id: req.params.id } });
    if (!appRecord) throw AppError.notFound('Admission application not found');
    if (appRecord.status === 'ENROLLED') throw AppError.conflict('Applicant is already enrolled');

    const enrollmentNo = `ENR-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const rollNo = `ROLL-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const result = await db.$transaction(async (tx) => {
      let student = await tx.student.findUnique({ where: { userId: appRecord.userId } });
      if (!student) {
        student = await tx.student.create({
          data: {
            rollNo,
            userId: appRecord.userId,
            courseId: appRecord.courseId,
            sectionId: req.body.sectionId ?? null,
            dateOfBirth: appRecord.dateOfBirth,
            address: appRecord.address,
          },
        });
      }

      const enrollment = await tx.enrollment.create({
        data: {
          enrollmentNo,
          applicationId: appRecord.id,
          studentId: student.id,
          academicYearId: appRecord.academicYearId,
          sectionId: req.body.sectionId ?? null,
        },
      });

      await tx.admissionApplication.update({
        where: { id: appRecord.id },
        data: { status: 'ENROLLED' },
      });

      return { student, enrollment };
    });

    await recordAuditLog(db, {
      actorId: req.user.id,
      action: 'ADMISSION_ENROLLED',
      entityType: 'Enrollment',
      entityId: result.enrollment.id,
      req,
      statusCode: 201,
      metadata: { enrollmentNo, rollNo },
    });

    return sendSuccess(res, result, 201);
  })
);

export default router;
