import crypto from 'node:crypto';
import { Router } from 'express';
import { prisma as defaultPrisma } from '../config/prisma.js';
import { authenticate, requirePermissions } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { createCrudRouter } from '../utils/crudRouter.js';
import { recordAuditLog } from '../services/audit.service.js';

const router = Router();
const getDb = (req) => req.app?.locals?.db || defaultPrisma;

router.use(
  '/fee-structures',
  createCrudRouter({
    model: 'feeStructure',
    entityType: 'FeeStructure',
    readPermission: 'fees:read',
    writePermission: 'fees:manage',
    include: { course: true, academicYear: true },
  })
);

router.use(
  '/scholarships',
  createCrudRouter({
    model: 'scholarship',
    entityType: 'Scholarship',
    readPermission: 'fees:read',
    writePermission: 'fees:manage',
  })
);

router.use(
  '/fees',
  createCrudRouter({
    model: 'fee',
    entityType: 'Fee',
    readPermission: 'fees:read',
    writePermission: 'fees:manage',
    include: { student: true, feeStructure: true, scholarship: true, payments: true },
  })
);

router.use(
  '/payments',
  createCrudRouter({
    model: 'payment',
    entityType: 'Payment',
    readPermission: 'fees:read',
    writePermission: 'fees:manage',
    orderBy: { paidAt: 'desc' },
    include: { fee: true },
  })
);

// Record a fee payment & auto-update fee paidAmount/status
router.post(
  '/fees/:id/pay',
  authenticate,
  requirePermissions('fees:manage'),
  asyncHandler(async (req, res) => {
    const db = getDb(req);
    const fee = await db.fee.findUnique({ where: { id: req.params.id } });
    if (!fee) throw AppError.notFound('Fee record not found');

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw AppError.badRequest('Payment amount must be a positive number');
    }

    const receiptNo = `RCPT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const result = await db.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          feeId: fee.id,
          receiptNo,
          amount,
          method: req.body.method || 'RAZORPAY',
          transactionId: req.body.transactionId ?? null,
          status: 'SUCCESS',
        },
      });

      const newPaid = Number(fee.paidAmount) + amount;
      const status = newPaid >= Number(fee.netAmount) ? 'PAID' : 'PARTIAL';

      const updatedFee = await tx.fee.update({
        where: { id: fee.id },
        data: { paidAmount: newPaid, status },
      });

      return { payment, fee: updatedFee };
    });

    await recordAuditLog(db, {
      actorId: req.user.id,
      action: 'FEE_PAYMENT_RECORDED',
      entityType: 'Payment',
      entityId: result.payment.id,
      req,
      statusCode: 201,
      metadata: { receiptNo, amount, feeId: fee.id },
    });

    return sendSuccess(res, result, 201);
  })
);

export default router;
