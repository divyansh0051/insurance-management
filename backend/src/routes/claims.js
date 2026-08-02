import express from 'express';
import { z } from 'zod';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

const claimSchema = z.object({
  claimAmount: z.number().positive('Claim amount must be positive'),
  reason: z.string().min(1, 'Reason is required')
});

// POST /claims - submit a claim (Admin, Agent, Customer)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { policyId, claimAmount, reason } = req.body;
    const numAmount = parseFloat(claimAmount);
    
    if (!policyId) {
      return res.status(400).json({ success: false, message: 'Policy is required' });
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Claim amount must be positive' });
    }

    const policy = await prisma.policy.findUnique({ where: { id: policyId } });
    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    const claim = await prisma.claim.create({
      data: {
        policyId,
        claimAmount: numAmount,
        reason: reason || 'Claim filed',
        status: 'SUBMITTED',
        submissionDate: new Date()
      }
    });

    return res.status(201).json({
      success: true,
      data: claim
    });
  } catch (error) {
    next(error);
  }
});

// POST /policies/:policyId/claims - customer submits claim
router.post('/:policyId/claims', authenticate, async (req, res, next) => {
  try {
    const { claimAmount, reason } = claimSchema.parse(req.body);
    const { policyId } = req.params;

    // Load customer profile
    const customer = await prisma.customer.findUnique({
      where: { userId: req.user.id }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found',
        errors: null
      });
    }

    // Load policy and verify ownership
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

    if (policy.customerId !== customer.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot submit a claim against a policy you do not own',
        errors: null
      });
    }

    if (policy.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Cannot file a claim against an inactive, expired, or cancelled policy',
        errors: null
      });
    }

    const claim = await prisma.claim.create({
      data: {
        policyId,
        claimAmount,
        reason,
        status: 'SUBMITTED',
        submissionDate: new Date()
      }
    });

    return res.status(201).json({
      success: true,
      data: claim
    });
  } catch (error) {
    next(error);
  }
});

// GET /claims - list (scoped to own for customers, all for agents/admins)
router.get('/', authenticate, async (req, res, next) => {
  try {
    let where = {};

    if (req.user.role === 'CUSTOMER') {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.id }
      });
      if (!customer) {
        return res.json({
          success: true,
          data: []
        });
      }
      where = {
        policy: {
          customerId: customer.id
        }
      };
    }

    const claims = await prisma.claim.findMany({
      where,
      include: {
        policy: {
          include: {
            customer: true
          }
        }
      },
      orderBy: { submissionDate: 'desc' }
    });

    return res.json({
      success: true,
      data: claims
    });
  } catch (error) {
    next(error);
  }
});

// GET /claims/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const claim = await prisma.claim.findUnique({
      where: { id: req.params.id },
      include: {
        policy: {
          include: {
            customer: true
          }
        }
      }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found',
        errors: null
      });
    }

    if (req.user.role === 'CUSTOMER') {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.id }
      });
      if (!customer || claim.policy.customerId !== customer.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot access this claim',
          errors: null
        });
      }
    }

    return res.json({
      success: true,
      data: claim
    });
  } catch (error) {
    next(error);
  }
});

// PUT /claims/:id/verify - agent only
router.put('/:id/verify', authenticate, requireRole('AGENT'), async (req, res, next) => {
  try {
    const checkClaim = await prisma.claim.findUnique({
      where: { id: req.params.id }
    });

    if (!checkClaim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found',
        errors: null
      });
    }

    if (checkClaim.status !== 'SUBMITTED') {
      return res.status(400).json({
        success: false,
        message: 'Only claims in SUBMITTED state can be verified.',
        errors: null
      });
    }

    const updated = await prisma.claim.update({
      where: { id: req.params.id },
      data: {
        status: 'VERIFIED'
      }
    });

    return res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

// PUT /claims/:id/approve - agent/admin
router.put('/:id/approve', authenticate, requireRole('AGENT', 'ADMIN'), async (req, res, next) => {
  try {
    const checkClaim = await prisma.claim.findUnique({
      where: { id: req.params.id }
    });

    if (!checkClaim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found',
        errors: null
      });
    }

    const updated = await prisma.claim.update({
      where: { id: req.params.id },
      data: {
        status: 'APPROVED'
      }
    });

    return res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

// PUT /claims/:id/reject - agent/admin
router.put('/:id/reject', authenticate, requireRole('AGENT', 'ADMIN'), async (req, res, next) => {
  try {
    const checkClaim = await prisma.claim.findUnique({
      where: { id: req.params.id }
    });

    if (!checkClaim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found',
        errors: null
      });
    }

    const updated = await prisma.claim.update({
      where: { id: req.params.id },
      data: {
        status: 'REJECTED'
      }
    });

    return res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /claims/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const claim = await prisma.claim.findUnique({
      where: { id: req.params.id },
      include: { policy: true }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found',
        errors: null
      });
    }

    if (req.user.role === 'CUSTOMER') {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.id }
      });
      if (!customer || claim.policy?.customerId !== customer.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden',
          errors: null
        });
      }
    }

    await prisma.claim.delete({
      where: { id: req.params.id }
    });

    return res.json({
      success: true,
      message: 'Claim deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
