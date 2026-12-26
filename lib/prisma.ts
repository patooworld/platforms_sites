import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

const createMockModel = () => ({
  findMany: async () => [],
  findFirst: async () => null,
  findUnique: async () => null,
  create: async (args?: any) => ({
    id: `mock-${Date.now()}`,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...(args?.data ?? {}),
  }),
  update: async (args?: any) => ({
    id: args?.where?.id ?? `mock-${Date.now()}`,
    updatedAt: new Date(),
    ...(args?.data ?? {}),
  }),
  delete: async (args?: any) => ({ id: args?.where?.id ?? null }),
  count: async () => 0,
  upsert: async (args?: any) => ({
    id: `mock-${Date.now()}`,
    ...(args?.create ?? args?.update ?? {}),
  }),
  createMany: async () => ({ count: 0 }),
});

function createPrismaClient(): PrismaClient {
  const hasDatabaseUrl = Boolean(
    process.env.POSTGRES_PRISMA_URL || process.env.DATABASE_URL,
  );

  if (!hasDatabaseUrl) {
    console.warn("[AI Studio] Database not connected — using in-memory mock");
    const mockModel = createMockModel();
    return new Proxy(
      {
        $connect: async () => {},
        $disconnect: async () => {},
      } as unknown as PrismaClient,
      {
        get(target, prop) {
          if (prop in target) return (target as any)[prop];
          return mockModel;
        },
      },
    );
  }

  try {
    return new PrismaClient();
  } catch {
    console.warn("[AI Studio] Database not connected — using in-memory mock");
    const mockModel = createMockModel();
    return new Proxy({} as PrismaClient, {
      get: () => mockModel,
    });
  }
}

const prisma = global.prisma || createPrismaClient();

if (process.env.NODE_ENV === "development") global.prisma = prisma;

export default prisma;
