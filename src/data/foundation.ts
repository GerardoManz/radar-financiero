import "server-only";

import { formatMxn } from "@/lib/money";

export type FoundationStatus =
  | { databaseAvailable: false; reason: string }
  | { databaseAvailable: true; seedAvailable: false }
  | {
      databaseAvailable: true;
      seedAvailable: true;
      database: "PostgreSQL";
      operations: number;
      accounts: number;
      categories: number;
      subscriptions: number;
      installmentPlans: number;
      referenceDate: string;
      netConsumption: string;
    };

export async function getFoundationStatus(): Promise<FoundationStatus> {
  if (!process.env.DATABASE_URL) {
    return { databaseAvailable: false, reason: "La conexión a PostgreSQL no está configurada." };
  }

  try {
    const { db } = await import("@/lib/db");
    const demoUserId = "demo-user-radar-financiero";
    const [operations, accounts, categories, subscriptions, installmentPlans, seedRun] =
      await Promise.all([
        db.financialOperation.count({ where: { userId: demoUserId } }),
        db.financialAccount.count({ where: { userId: demoUserId } }),
        db.category.count({ where: { userId: demoUserId } }),
        db.subscription.count({ where: { userId: demoUserId } }),
        db.installmentPlan.count({ where: { userId: demoUserId } }),
        db.demoSeedRun.findUnique({
          where: { userId_seedKey: { userId: demoUserId, seedKey: "radar-demo-v1" } },
        }),
      ]);

    const totals = seedRun?.controlTotals as Record<string, string> | undefined;

    if (!seedRun) {
      return { databaseAvailable: true, seedAvailable: false };
    }

    return {
      databaseAvailable: true,
      seedAvailable: true,
      database: "PostgreSQL",
      operations,
      accounts,
      categories,
      subscriptions,
      installmentPlans,
      referenceDate: seedRun.referenceDate.toISOString().slice(0, 10),
      netConsumption: totals?.netRecognizedConsumptionMinor
        ? formatMxn(BigInt(totals.netRecognizedConsumptionMinor))
        : "Sin datos",
    };
  } catch {
    return {
      databaseAvailable: false,
      reason: "No fue posible verificar PostgreSQL. Revisa la configuración del servidor.",
    };
  }
}
