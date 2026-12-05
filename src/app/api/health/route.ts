import { NextResponse } from "next/server";
import { company } from "@/config/company";
import { checkDatabase } from "@/lib/db-health";

export async function GET(): Promise<NextResponse> {
  const database = await checkDatabase();

  return NextResponse.json(
    {
      status: database.ok ? "ok" : "degraded",
      database,
      company: {
        name: company.name,
        currency: company.currency,
        timezone: company.timezone,
      },
      timestamp: new Date().toISOString(),
    },
    { status: database.ok ? 200 : 503 },
  );
}
