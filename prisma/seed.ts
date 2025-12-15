import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Start seeding...');

  // Hash password
  const hashedPassword = await bcrypt.hash('admin123', 10);

  // Delete existing users (optional - for clean slate)
  console.log('🗑️  Cleaning existing data...');
  await prisma.user.deleteMany({
    where: {
      email: {
        in: ['admin@example.com', 'user@example.com'],
      },
    },
  });

  // Create Admin User
  console.log('👤 Creating admin user...');
  const admin = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin User',
      password: hashedPassword,
      role: Role.ADMIN,
      emailVerified: true,
    },
  });
  console.log(`✅ Admin created: ${admin.email} (ID: ${admin.id})`);

  // Create Regular User
  console.log('👤 Creating regular user...');
  const user = await prisma.user.create({
    data: {
      email: 'user@example.com',
      name: 'Test User',
      password: hashedPassword,
      role: Role.USER,
      emailVerified: true,
    },
  });
  console.log(`✅ User created: ${user.email} (ID: ${user.id})`);

  // Create Categories for Admin
  console.log('🏷️  Creating categories...');

  const workCategory = await prisma.category.create({
    data: {
      name: 'Work',
      color: '#FF5733',
      userId: admin.id,
    },
  });
  console.log(`✅ Category created: ${workCategory.name}`);

  const personalCategory = await prisma.category.create({
    data: {
      name: 'Personal',
      color: '#33FF57',
      userId: admin.id,
    },
  });
  console.log(`✅ Category created: ${personalCategory.name}`);

  const urgentCategory = await prisma.category.create({
    data: {
      name: 'Urgent',
      color: '#FF3333',
      userId: admin.id,
    },
  });
  console.log(`✅ Category created: ${urgentCategory.name}`);

  console.log('🎉 Seeding finished successfully!');
  console.log('\n📝 Login credentials:');
  console.log('Admin: admin@example.com / admin123');
  console.log('User:  user@example.com / admin123');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error during seeding:');
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
