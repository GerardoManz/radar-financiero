import { NextResponse } from "next/server";

import { db } from "@/lib/db";

export async function GET() {
  const startedAt = Date.now();
  const timestamp = new Date().toISOString();

  try {
    await db.$queryRaw`SELECT 1`;
    const latencyMs = Date.now() - startedAt;
    return NextResponse.json(
      {
        status: "ok",
        version: "1.0.0",
        database: "up",
        latencyMs,
        timestamp,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        database: "down",
        timestamp,
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
