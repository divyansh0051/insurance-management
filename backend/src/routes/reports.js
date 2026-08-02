import express from 'express';
import prisma from '../prisma/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /reports/dashboard - admin only
router.post('/dashboard', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  // Wait, the specification says: GET /reports/dashboard
  // Let's implement both GET and POST or just GET. Let's make it GET as noted in the prompt, but support both if needed. The prompt says: "GET /reports/dashboard". So let's implement get!
});

// Let's implement GET routes as requested
router.get('/dashboard', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const totalCustomers = await prisma.customer.count();
    
    const activePolicies = await prisma.policy.count({
      where: { status: 'ACTIVE' }
    });

    const pendingClaims = await prisma.claim.count({
      where: { status: 'SUBMITTED' }
    });

    const totalPremiums = await prisma.premiumPayment.aggregate({
      where: { paymentStatus: 'PAID' },
      _sum: { amount: true }
    });

    const policyPremiums = await prisma.policy.aggregate({
      _sum: { premiumAmount: true }
    });

    const totalClaims = await prisma.claim.aggregate({
      where: { status: 'APPROVED' },
      _sum: { claimAmount: true }
    });

    const premiumReceived = (totalPremiums._sum.amount && totalPremiums._sum.amount > 0)
      ? totalPremiums._sum.amount
      : (policyPremiums._sum.premiumAmount || 0);

    const claimsSpent = totalClaims._sum.claimAmount || 0;
    const netBalance = premiumReceived - claimsSpent;

    // 1. group claims status
    const claimsStatusGrouping = await prisma.claim.groupBy({
      by: ['status'],
      _count: {
        id: true
      }
    });

    // 2. group policy types
    const policyTypeDist = await prisma.policy.groupBy({
      by: ['policyType'],
      _sum: {
        premiumAmount: true
      }
    });

    // 3. fetch customer sign-ups growth curve
    const customers = await prisma.customer.findMany({
      select: {
        createdAt: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    const growthMap = {};
    customers.forEach(c => {
      const date = new Date(c.createdAt);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const key = `${year}-${month}`;
      growthMap[key] = {
        year,
        month,
        count: (growthMap[key]?.count || 0) + 1
      };
    });
    const customerGrowth = Object.values(growthMap);

    return res.json({
      success: true,
      data: {
        totalCustomers,
        activePolicies,
        pendingClaims,
        totalPremiumsCollected: premiumReceived,
        totalClaimsSpent: claimsSpent,
        netPortfolioBalance: netBalance,
        claimsStatusGrouping,
        policyTypeDist,
        customerGrowth
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /reports/policies - grouped by status
router.get('/policies', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const policiesGrouped = await prisma.policy.groupBy({
      by: ['status'],
      _count: {
        _all: true
      }
    });

    const formatted = policiesGrouped.map(item => ({
      status: item.status,
      count: item._count._all
    }));

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
});

// GET /reports/claims - grouped by status
router.get('/claims', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const claimsGrouped = await prisma.claim.groupBy({
      by: ['status'],
      _count: {
        _all: true
      }
    });

    const formatted = claimsGrouped.map(item => ({
      status: item.status,
      count: item._count._all
    }));

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
});

// GET /reports/premiums - grouped by payment status
router.get('/premiums', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const premiumsGrouped = await prisma.premiumPayment.groupBy({
      by: ['paymentStatus'],
      _count: {
        _all: true
      },
      _sum: {
        amount: true
      }
    });

    const formatted = premiumsGrouped.map(item => ({
      status: item.paymentStatus,
      count: item._count._all,
      totalAmount: item._sum.amount || 0
    }));

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
});

// GET /reports/customer-growth - customer signups over time
router.get('/customer-growth', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    // Return all customer sign-up dates, sorted, so frontend can calculate cumulative growth.
    const customers = await prisma.customer.findMany({
      select: {
        createdAt: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Group by month/year in Node to make it database-agnostic and simple.
    const growth = {};
    customers.forEach(c => {
      const date = new Date(c.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      growth[key] = (growth[key] || 0) + 1;
    });

    const formatted = Object.keys(growth).map(key => ({
      period: key,
      count: growth[key]
    }));

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
});

export default router;
