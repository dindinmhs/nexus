
import { PrismaClient } from './generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
dotenv.config();
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5433/nexus?schema=public' });
const prisma = new PrismaClient({ adapter });
prisma.supplyNode.findMany({ where: { type: 'PORT' } }).then(nodes => {
  const sulawesi = nodes.filter(n => n.lng >= 118 && n.lng <= 126 && n.lat >= -6 && n.lat <= 2);
  console.log('Total Ports:', nodes.length);
  console.log('Ports in Sulawesi:', sulawesi.map(n => n.name));
}).finally(() => prisma.$disconnect());

