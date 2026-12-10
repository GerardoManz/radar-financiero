import { NextResponse } from "next/server";

import { getCurrentUser } from "@/data/session";
import { deriveOfflineOwnerScope, getUserTimezone } from "@/data/user-settings";
import { db } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [accounts, timezone] = await Promise.all([
    db.financialAccount.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      select: { id: true, name: true, type: true, lastFour: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    getUserTimezone(user.id),
  ]);

  return NextResponse.json(
    {
      ownerScope: deriveOfflineOwnerScope(user.id),
      timezone,
      accounts,
    },
    { status: 200, headers: { "cache-control": "no-store" } },
  );
}
