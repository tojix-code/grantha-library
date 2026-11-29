import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Prisma 7 needs a driver adapter. The pg Pool connects lazily — only on
// the first query — so importing this module is safe at build time and
// without a live database. DATABASE_URL comes from the environment only.
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ??
    "postgresql://user:password@localhost:5432/grantha",
});

// PrismaClient singleton — one client per server process (Next.js dev reloads
// would otherwise open a new pool on every hot reload).
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg(pool),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
