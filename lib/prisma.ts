import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const pooledDatabaseUrl = process.env.DATABASE_URL_POOLED?.trim();
const directDatabaseUrl = process.env.DATABASE_URL?.trim();
const runtimeDatabaseUrl = pooledDatabaseUrl || directDatabaseUrl;

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    // Prisma resolves and validates the datasource when a query is executed.
    // Module loading (including Next.js build analysis) needs no connection.
    ...(runtimeDatabaseUrl ? { datasources: { db: { url: runtimeDatabaseUrl } } } : {}),
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
