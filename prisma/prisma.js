const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      password: hashedPassword,
      role: Role.ADMIN,
      emailVerified: true,
    },
  });

  console.log('✅ Admin user created:', admin.email);

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      name: 'Test User',
      password: hashedPassword,
      role: Role.USER,
      emailVerified: true,
    },
  });

  console.log('✅ Regular user created:', user.email);

  const workCategory = await prisma.category.create({
    data: {
      name: 'Work',
      color: '#FF5733',
      userId: admin.id,
    },
  });

  const personalCategory = await prisma.category.create({
    data: {
      name: 'Personal',
      color: '#33FF57',
      userId: admin.id,
    },
  });

  console.log('✅ Default categories created');
  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
