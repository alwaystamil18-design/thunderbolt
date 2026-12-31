import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

let prismaInstance = globalForPrisma.__collegeErpPrisma;

if (!prismaInstance) {
  prismaInstance = new PrismaClient({
    log: env.isProd ? ['error', 'warn'] : env.isTest ? ['error'] : ['warn', 'error'],
  });
  if (!env.isProd) {
    globalForPrisma.__collegeErpPrisma = prismaInstance;
  }
}

export const prisma = prismaInstance;

export async function disconnectPrisma() {
  await prisma.$disconnect();
}
