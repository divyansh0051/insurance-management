import express from 'express';
import { z } from 'zod';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

const paymentSchema = z.object({
  policyId: z.string().min(1, 'Policy ID is required'),
  amount: z.number().positive('Amount must be positive'),
  paymentStatus: z.enum(['PAID', 'PENDING', 'OVERDUE']).optional().default('PAID')
});

// GET /api/payments - list all premium payments
router.get('/', authenticate, async (req, res, next) => {
  try {
    const where = {};
    if (req.user.role === 'CUSTOMER') {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.id }
      });
      if (!customer) {
        return res.json({ success: true, data: [] });
      }
      where.policy = { customerId: customer.id };
    }

    const payments = await prisma.premiumPayment.findMany({
      where,
      include: {
        policy: {
          include: {
            customer: {
              select: { name: true, email: true }
            }
          }
        }
      },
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

// POST /api/payments - record a payment
router.post('/', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const { policyId, amount, paymentStatus } = paymentSchema.parse(req.body);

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

    const payment = await prisma.premiumPayment.create({
      data: {
        policyId,
        amount,
        paymentStatus,
        paymentDate: new Date()
      },
      include: {
        policy: {
          include: {
            customer: { select: { name: true, email: true } }
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/payments/:id - delete a payment record
router.delete('/:id', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const payment = await prisma.premiumPayment.findUnique({ where: { id: req.params.id } });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found',
        errors: null
      });
    }

    await prisma.premiumPayment.delete({ where: { id: req.params.id } });

    return res.json({
      success: true,
      message: 'Payment record deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
