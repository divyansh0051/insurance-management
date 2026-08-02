import express from 'express';
import { z } from 'zod';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

const recordPaymentSchema = z.object({
  amount: z.number().positive('Payment amount must be positive'),
  paymentStatus: z.enum(['PAID', 'PENDING', 'OVERDUE']).optional().default('PAID')
});

// GET /premiums/overdue - admin/agent only (MUST place before GET /policies/:id/premiums)
router.get('/overdue', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const overduePayments = await prisma.premiumPayment.findMany({
      where: {
        paymentStatus: 'OVERDUE'
      },
      include: {
        policy: {
          include: {
            customer: true
          }
        }
      },
      orderBy: { paymentDate: 'desc' }
    });

    return res.json({
      success: true,
      data: overduePayments
    });
  } catch (error) {
    next(error);
  }
});

// POST /policies/:id/premiums - admin/agent record payment
router.post('/:policyId/premiums', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const { amount, paymentStatus } = recordPaymentSchema.parse(req.body);
    const { policyId } = req.params;

    const policy = await prisma.policy.findUnique({
      where: { id: policyId }
    });

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found',
        errors: null
      });
    }

    const premiumPayment = await prisma.premiumPayment.create({
      data: {
        policyId,
        amount,
        paymentStatus,
        paymentDate: new Date()
      }
    });

    return res.status(201).json({
      success: true,
      data: premiumPayment
    });
  } catch (error) {
    next(error);
  }
});

// GET /policies/:id/premiums - fetch premium payments history
router.get('/:policyId/premiums', authenticate, async (req, res, next) => {
  try {
    const { policyId } = req.params;

    const policy = await prisma.policy.findUnique({
      where: { id: policyId }
    });

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found',
        errors: null
      });
    }

    if (req.user.role === 'CUSTOMER') {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.id }
      });
      if (!customer || policy.customerId !== customer.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot view payment history for this policy',
          errors: null
        });
      }
    }

    const payments = await prisma.premiumPayment.findMany({
      where: { policyId },
      orderBy: { paymentDate: 'desc' }
    });

    return res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    next(error);
  }
});

export default router;
