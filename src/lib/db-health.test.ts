import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { checkDatabase } from "./db-health";

describe("checkDatabase", () => {
  it("reports ok when the query succeeds", async () => {
    const db = { $queryRaw: async () => [{ "?column?": 1 }] } as unknown as Pick<
      PrismaClient,
      "$queryRaw"
    >;
    await expect(checkDatabase(db)).resolves.toMatchObject({ ok: true });
  });

  it("reports failure when the query throws", async () => {
    const db = {
      $queryRaw: async () => {
        throw new Error("connection refused");
      },
    } as unknown as Pick<PrismaClient, "$queryRaw">;
    await expect(checkDatabase(db)).resolves.toMatchObject({ ok: false });
  });
});
