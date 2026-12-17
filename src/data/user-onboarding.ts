import "server-only";

import { db } from "@/lib/db";

const STARTER_CATEGORIES: ReadonlyArray<{ name: string; slug: string }> = [
  { name: "Gastos hormiga", slug: "gastos-hormiga" },
  { name: "Música", slug: "musica" },
  { name: "Video", slug: "video" },
  { name: "Software, nube e IA", slug: "software-nube-e-ia" },
  { name: "Alimentos y salidas", slug: "alimentos-y-salidas" },
  { name: "Servicios", slug: "servicios" },
  { name: "Transporte", slug: "transporte" },
  { name: "Entretenimiento", slug: "entretenimiento" },
  { name: "Vivienda", slug: "vivienda" },
  { name: "Salud", slug: "salud" },
  { name: "Ahorro e inversión", slug: "ahorro-e-inversion" },
];

export async function ensureUserOnboarding(userId: string): Promise<void> {
  // Read-first fast path: avoid DB writes on every request for already-onboarded users (ARC-03).
  const existingSettings = await db.userSettings.findUnique({
    where: { userId },
    select: { userId: true },
  });
  if (existingSettings) {
    return;
  }

  await db.userSettings.upsert({
    where: { userId },
    create: {
      userId,
      timezone: "America/Mexico_City",
      antExpenseThresholdMinor: 15000n,
    },
    update: {},
  });

  const existingCount = await db.category.count({ where: { userId } });
  if (existingCount > 0) return;

  await db.category.createMany({
    data: STARTER_CATEGORIES.map((category) => ({
      userId,
      name: category.name,
      slug: category.slug,
      isSystem: true,
    })),
    skipDuplicates: true,
  });
}
