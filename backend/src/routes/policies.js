import express from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

const policySchema = z.object({
  customerId: z.string(),
  policyType: z.string().min(1, 'Policy type is required'),
  policyNumber: z.string().min(1, 'Policy number is required'),
  premiumAmount: z.number().positive('Premium amount must be positive'),
  startDate: z.string().transform((val) => new Date(val)),
  endDate: z.string().transform((val) => new Date(val)),
  status: z.enum(['ACTIVE', 'EXPIRED', 'CANCELLED']).optional().default('ACTIVE')
});

const renewSchema = z.object({
  endDate: z.string().transform((val) => new Date(val))
});

// GET /policies/expiring - admin/agent only (MUST place before GET /policies/:id)
router.get('/expiring', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const today = new Date();

    const policies = await prisma.policy.findMany({
      where: {
        endDate: {
          gte: today,
          lte: thirtyDaysFromNow
        },
        status: 'ACTIVE'
      },
      include: {
        customer: true
      }
    });

    return res.json({
      success: true,
      data: policies
    });
  } catch (error) {
    next(error);
  }
});

// POST /policies - admin/agent only
router.post('/', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const data = policySchema.parse(req.body);

    // Verify customer exists
    const customer = await prisma.customer.findUnique({
      where: { id: data.customerId }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer for this policy does not exist',
        errors: null
      });
    }

    const policy = await prisma.policy.create({
      data: {
        ...data,
        agentId: req.user.role === 'AGENT' ? req.user.id : null
      }
    });

    return res.status(201).json({
      success: true,
      data: policy
    });
  } catch (error) {
    next(error);
  }
});

// GET /policies - list (scoped logically)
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
      where.customerId = customer.id;
    }

    const policies = await prisma.policy.findMany({
      where,
      include: {
        customer: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      success: true,
      data: policies
    });
  } catch (error) {
    next(error);
  }
});

// GET /policies/:id - get specific
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const policy = await prisma.policy.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        claims: true,
        payments: true
      }
    });

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found',
        errors: null
      });
    }

    // Role check logic
    if (req.user.role === 'CUSTOMER') {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.id }
      });
      if (!customer || policy.customerId !== customer.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot access this policy profile',
          errors: null
        });
      }
    }

    return res.json({
      success: true,
      data: policy
    });
  } catch (error) {
    next(error);
  }
});

// GET /policies/:id/download - generate and download PDF
router.get('/:id/download', authenticate, async (req, res, next) => {
  try {
    const policy = await prisma.policy.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        agent: {
          select: { name: true, email: true }
        }
      }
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
          message: 'Forbidden',
          errors: null
        });
      }
    }

    // Create PDF document
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=policy-${policy.policyNumber}.pdf`);

    doc.pipe(res);

    // Styling & Content
    doc.fillColor('#0284c7').fontSize(24).text('INSURANCE POLICY DOCUMENT', { align: 'center' });
    doc.moveDown();
    
    doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    doc.fillColor('#1f2937').fontSize(14).text(`Policy Number: ${policy.policyNumber}`);
    doc.text(`Policy Type: ${policy.policyType}`);
    doc.text(`Premium Amount: $${policy.premiumAmount.toFixed(2)}`);
    doc.text(`Status: ${policy.status}`);
    doc.text(`Start Date: ${policy.startDate.toLocaleDateString()}`);
    doc.text(`End Date: ${policy.endDate.toLocaleDateString()}`);
    
    doc.moveDown();
    doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    doc.fontSize(16).text('Customer Details', { underline: true });
    doc.fontSize(14).text(`Name: ${policy.customer.name}`);
    doc.text(`Email: ${policy.customer.email}`);
    doc.text(`Phone: ${policy.customer.phone}`);
    doc.text(`Address: ${policy.customer.address}`);

    if (policy.agent) {
      doc.moveDown();
      doc.fontSize(16).text('Assigned Agent', { underline: true });
      doc.fontSize(14).text(`Name: ${policy.agent.name}`);
      doc.text(`Email: ${policy.agent.email}`);
    }

    doc.moveDown(2);
    doc.fontSize(10).fillColor('#9ca3af').text('This is a computer generated certificate. No signature required.', { align: 'center' });

    doc.end();

  } catch (error) {
    next(error);
  }
});

// PUT /policies/:id/renew - admin/agent only
router.put('/:id/renew', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const { endDate } = renewSchema.parse(req.body);

    const checkPolicy = await prisma.policy.findUnique({
      where: { id: req.params.id }
    });

    if (!checkPolicy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found',
        errors: null
      });
    }

    const updated = await prisma.policy.update({
      where: { id: req.params.id },
      data: {
        endDate,
        status: 'ACTIVE'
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

// PUT /policies/:id/cancel - admin/agent only
router.put('/:id/cancel', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const checkPolicy = await prisma.policy.findUnique({
      where: { id: req.params.id }
    });

    if (!checkPolicy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found',
        errors: null
      });
    }

    const updated = await prisma.policy.update({
      where: { id: req.params.id },
      data: {
        status: 'CANCELLED'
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

// DELETE /policies/:id - admin/agent only
router.delete('/:id', authenticate, requireRole('ADMIN', 'AGENT'), async (req, res, next) => {
  try {
    const policy = await prisma.policy.findUnique({
      where: { id: req.params.id }
    });

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found',
        errors: null
      });
    }

    await prisma.policy.delete({
      where: { id: req.params.id }
    });

    return res.json({
      success: true,
      message: 'Policy deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
