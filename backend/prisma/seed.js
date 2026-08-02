import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Database...');

  // Clean the database
  await prisma.premiumPayment.deleteMany({});
  await prisma.claim.deleteMany({});
  await prisma.document.deleteMany({});
  await prisma.policy.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.user.deleteMany({});

  // Hash passwords
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const agentPassword = await bcrypt.hash('Agent123!', 10);
  const customerPassword = await bcrypt.hash('Customer123!', 10);

  // 1. Create Admin User
  const adminUser = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: 'admin@insurance.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  // 2. Create Agent User
  const agentUser = await prisma.user.create({
    data: {
      name: 'John Agent',
      email: 'agent@insurance.com',
      password: agentPassword,
      role: 'AGENT',
    },
  });

  // 3. Create Customer User
  const customerUser = await prisma.user.create({
    data: {
      name: 'Alice Customer',
      email: 'customer@insurance.com',
      password: customerPassword,
      role: 'CUSTOMER',
    },
  });

  // 4. Create Customer Profile
  const customerProfile = await prisma.customer.create({
    data: {
      userId: customerUser.id,
      name: 'Alice Customer',
      dob: new Date('1995-04-12'),
      phone: '123-456-7890',
      address: '123 Spruce St, Seattle, WA',
      email: 'customer@insurance.com',
      status: 'active',
    },
  });

  // 5. Create a Policy
  const policy = await prisma.policy.create({
    data: {
      customerId: customerProfile.id,
      agentId: agentUser.id,
      policyType: 'Auto Insurance',
      policyNumber: 'POL-AUTO-98765',
      premiumAmount: 150.00,
      startDate: new Date(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
      status: 'ACTIVE',
    },
  });

  // 6. Create Premium Payment
  await prisma.premiumPayment.create({
    data: {
      policyId: policy.id,
      amount: 150.00,
      paymentDate: new Date(),
      paymentStatus: 'PAID',
    },
  });

  console.log('Seeding finished successfully!');
  console.log('----------------------------------------------------');
  console.log('SEEDED LOGIN CREDENTIALS:');
  console.log('1. Admin:    email: admin@insurance.com    password: Admin123!');
  console.log('2. Agent:    email: agent@insurance.com    password: Agent123!');
  console.log('3. Customer: email: customer@insurance.com password: Customer123!');
  console.log('----------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
