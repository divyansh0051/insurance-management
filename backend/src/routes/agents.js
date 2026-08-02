import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

const agentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

// GET /api/agents - admin only
router.get('/', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const agents = await prisma.user.findMany({
      where: { role: 'AGENT' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      success: true,
      data: agents
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/agents - admin create agent
router.post('/', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { name, email, password } = agentSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'User email already registered',
        errors: null
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const agent = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'AGENT'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    return res.status(201).json({
      success: true,
      data: agent
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/agents/:id - admin delete agent
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const agent = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!agent || agent.role !== 'AGENT') {
      return res.status(404).json({
        success: false,
        message: 'Agent record not found',
        errors: null
      });
    }

    await prisma.user.delete({ where: { id: req.params.id } });

    return res.json({
      success: true,
      message: 'Agent account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
