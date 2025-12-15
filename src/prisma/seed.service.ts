import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService {
  constructor(private prisma: PrismaService) {}

  async seed() {
    console.log('🌱 Seeding database...');

    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create Admin
    const admin = await this.prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        email: 'admin@example.com',
        name: 'Admin User',
        password: hashedPassword,
        role: 'ADMIN',
        emailVerified: true,
      },
    });

    console.log('✅ Admin created:', admin.email);

    // Create User
    const user = await this.prisma.user.upsert({
      where: { email: 'user@example.com' },
      update: {},
      create: {
        email: 'user@example.com',
        name: 'Test User',
        password: hashedPassword,
        role: 'USER',
        emailVerified: true,
      },
    });

    console.log('✅ User created:', user.email);

    // Categories
    await this.prisma.category.upsert({
      where: { id: 1 },
      update: {},
      create: { name: 'Work', color: '#FF5733', userId: admin.id },
    });

    await this.prisma.category.upsert({
      where: { id: 2 },
      update: {},
      create: { name: 'Personal', color: '#33FF57', userId: admin.id },
    });

    console.log('✅ Categories created');
    console.log('🎉 Seeding completed!');

    return { success: true };
  }
}
