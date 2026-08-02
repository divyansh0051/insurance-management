import express from 'express';
import { z } from 'zod';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

const customerSchema = z.object({
  userId: z.string(),
  name: z.string().min(1, 'Name is required'),
  dob: z.string().transform((val) => new Date(val)),
  phone: z.string().min(1, 'Phone is required'),
  address: z.string().min(1, 'Address is required'),
  email: z.string().email(),
});

const customerEditSchema = z.object({
  name: z.string().min(1).optional(),
  dob: z.string().transform((val) => new Date(val)).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  email: z.string().email().optional(),
});

// Helper validation helper
const checkCustomerOwnership = async (req, res, customerId) => {
  if (req.user.role === 'CUSTOMER') {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });
    if (!customer || customer.userId !== req.user.id) {
      return false;
    }
  }
  return true;
};

// POST /customers - admin/agent only
router.post('/', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const validatedData = customerSchema.parse(req.body);
    
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: validatedData.userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Linked user not found',
        errors: null
      });
    }

    // Check if customer profile already exists for user
    const existing = await prisma.customer.findUnique({
      where: { userId: validatedData.userId }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Customer profile already exists for this user',
        errors: null
      });
    }

    const customer = await prisma.customer.create({
      data: validatedData
    });

    return res.status(201).json({
      success: true,
      data: customer
    });
  } catch (error) {
    next(error);
  }
});

// GET /customers - list, paginated, searchable by name/email (admin/agent only)
router.get('/', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    
    const skip = (page - 1) * limit;

    const where = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ]
    } : {};

    const [customers, total] = await prisma.$transaction([
      prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.customer.count({ where })
    ]);

    return res.json({
      success: true,
      data: {
        customers,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /customers/:id - view details
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const isOwner = await checkCustomerOwnership(req, res, req.params.id);
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access another customer\'s profile.',
        errors: null
      });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: { role: true, createdAt: true }
        }
      }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
        errors: null
      });
    }

    return res.json({
      success: true,
      data: customer
    });
  } catch (error) {
    next(error);
  }
});

// PUT /customers/:id - edit
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const isOwner = await checkCustomerOwnership(req, res, req.params.id);
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot edit another customer\'s profile.',
        errors: null
      });
    }

    const validatedData = customerEditSchema.parse(req.body);

    const updated = await prisma.customer.update({
      where: { id: req.params.id },
      data: validatedData
    });

    return res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

// GET /customers/:id/history - policies, claims, payments
router.get('/:id/history', authenticate, async (req, res, next) => {
  try {
    const isOwner = await checkCustomerOwnership(req, res, req.params.id);
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot view history for another customer.',
        errors: null
      });
    }

    const customerHistory = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        policies: {
          include: {
            claims: true,
            payments: true
          }
        }
      }
    });

    if (!customerHistory) {
      return res.status(404).json({
        success: false,
        message: 'Customer history not found',
        errors: null
      });
    }

    return res.json({
      success: true,
      data: {
        policies: customerHistory.policies,
        claims: customerHistory.policies.flatMap(p => p.claims),
        payments: customerHistory.policies.flatMap(p => p.payments)
      }
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /customers/:id - admin/agent only
router.delete('/:id', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer profile not found',
        errors: null
      });
    }

    // Delete customer profile first
    await prisma.customer.delete({
      where: { id: req.params.id }
    });

    // Optionally delete associated User account if exists
    if (customer.userId) {
      await prisma.user.delete({
        where: { id: customer.userId }
      }).catch(() => {}); // Ignore if user already deleted
    }

    return res.json({
      success: true,
      message: 'Customer profile deleted successfully'
    });
  } catch (error) {
    console.error('Delete customer error:', error);
    next(error);
  }
});

export default router;
