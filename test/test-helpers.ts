import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

let prismaInstance: PrismaClient | null = null;

function getPrisma(): PrismaClient {
  if (!prismaInstance) {
    const connectionString = process.env.DATABASE_URL;
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);

    prismaInstance = new PrismaClient({ adapter });
  }
  return prismaInstance;
}

export async function clearDatabase() {
  const prisma = getPrisma();
  await prisma.refreshToken.deleteMany();
  await prisma.todo.deleteMany();
  await prisma.user.deleteMany();
}

export async function closeDatabase() {
  const prisma = getPrisma();
  await prisma.$disconnect();
  prismaInstance = null;
}

export const prisma = new Proxy({} as PrismaClient, {
  get: (target, prop) => {
    return getPrisma()[prop as keyof PrismaClient];
  },
});
