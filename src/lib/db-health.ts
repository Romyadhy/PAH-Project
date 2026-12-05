import type { PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";

export async function checkDatabase(
  db: Pick<PrismaClient, "$queryRaw"> = prisma,
): Promise<{ ok: boolean; latencyMs: number }> {
  const startedAt = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - startedAt };
  } catch {
    return { ok: false, latencyMs: Date.now() - startedAt };
  }
}
