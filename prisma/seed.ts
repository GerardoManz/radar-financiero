import "dotenv/config";

import { Temporal } from "@js-temporal/polyfill";
import { PrismaPg } from "@prisma/adapter-pg";

import {
  AccountType,
  FinancingMode,
  InstallmentStatus,
  MovementKind,
  Necessity,
  OperationType,
  RecurrenceKind,
  SubscriptionFrequency,
  SubscriptionStatus,
} from "../src/generated/prisma/enums";
import { PrismaClient } from "../src/generated/prisma/client";
import { allocateMinorUnits, sumMinor } from "../src/lib/money";

const DEMO_USER_ID = "demo-user-radar-financiero";
const DEMO_EMAIL = "demo@radar-financiero.local";
const SEED_KEY = "radar-demo-v1";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL es obligatoria para ejecutar el seed.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const catalog = [
  ["Gastos hormiga", ["Café de conveniencia", "Snacks y tiendita", "Botellas de agua", "Antojos", "Propinas", "Estacionamiento", "Recargas menores", "Comisiones"]],
  ["Música", ["Spotify", "Apple Music", "Amazon Music", "YouTube Music"]],
  ["Video", ["Netflix", "Prime Video", "Complementos de Prime Video", "Disney+", "Max", "Crunchyroll", "Paramount+"]],
  ["Software, nube e IA", ["Google One", "iCloud", "ChatGPT", "Claude", "Suscripciones de aplicaciones"]],
  ["Entretenimiento", ["Cine", "Boletos", "Dulcería", "Coleccionables", "Eventos", "Cargos por servicio", "Merchandising", "Transporte de eventos"]],
  ["Alimentos y salidas", ["Supermercado", "Restaurantes", "Comida rápida", "Delivery", "Bares", "Salidas sociales"]],
  ["Comercio electrónico", ["Amazon", "Mercado Libre", "AliExpress", "Temu", "TikTok Shop", "Liverpool", "Tiendas departamentales"]],
  ["Vivienda", ["Renta", "Mantenimiento"]],
  ["Servicios", ["Electricidad", "Agua", "Internet", "Telefonía"]],
  ["Transporte", ["Combustible", "Transporte público", "Movilidad por aplicación"]],
  ["Salud", ["Consultas", "Medicamentos"]],
  ["Educación", ["Cursos", "Libros"]],
  ["Cuidado personal", ["Higiene", "Ropa"]],
  ["Ingresos", ["Nómina", "Ingreso adicional"]],
  ["Ahorro e inversión", ["Ahorro", "Inversión"]],
] as const;

const merchantNames = [
  "Comercio no especificado", "OXXO", "Café Local", "Spotify", "Netflix", "Google One",
  "Amazon", "Mercado Libre", "Temu", "AliExpress", "Uber Eats", "Rappi", "Cinépolis",
  "Ticketmaster", "Supermercado", "Restaurante Local", "Gasolinera", "CFE", "Telmex",
  "Farmacia", "Librería", "Liverpool", "Disney+", "ChatGPT", "Gimnasio",
];

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function dbDate(date: Temporal.PlainDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day));
}

function instantAtNoon(date: Temporal.PlainDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day, 18));
}

async function clearDemoScope(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) {
  const userId = DEMO_USER_ID;

  // FIN-09: Fail-closed verification of reserved synthetic demo identity BEFORE any delete
  const [existingById, existingByEmail] = await Promise.all([
    tx.user.findUnique({ where: { id: userId }, select: { id: true, email: true } }),
    tx.user.findUnique({ where: { email: DEMO_EMAIL }, select: { id: true, email: true } }),
  ]);

  if (existingById && existingById.email !== DEMO_EMAIL) {
    throw new Error("Abortando seed: DEMO_USER_ID pertenece a un usuario distinto del demo reservado.");
  }
  if (existingByEmail && existingByEmail.id !== userId) {
    throw new Error("Abortando seed: DEMO_EMAIL pertenece a un usuario distinto del demo reservado.");
  }
  if (!existingById) return;

  await tx.monthlyCloseOperation.deleteMany({ where: { close: { userId } } });
  await tx.auditEvent.deleteMany({ where: { userId } });
  await tx.paymentApplication.deleteMany({ where: { userId } });
  await tx.payment.deleteMany({ where: { userId } });
  await tx.installment.deleteMany({ where: { userId } });
  await tx.installmentPlan.deleteMany({ where: { userId } });
  await tx.refund.deleteMany({ where: { userId } });
  await tx.subscriptionOccurrence.deleteMany({ where: { userId } });
  await tx.subscriptionPrice.deleteMany({ where: { subscription: { userId } } });
  await tx.subscription.deleteMany({ where: { userId } });
  await tx.operationTag.deleteMany({ where: { operation: { userId } } });
  await tx.purchaseSplit.deleteMany({ where: { userId } });
  await tx.purchaseDetail.deleteMany({ where: { operation: { userId } } });
  await tx.accountMovement.deleteMany({ where: { userId } });
  await tx.monthlyClose.deleteMany({ where: { userId } });
  await tx.financialOperation.deleteMany({ where: { userId } });
  await tx.budget.deleteMany({ where: { userId } });
  await tx.goal.deleteMany({ where: { userId } });
  await tx.idempotencyRecord.deleteMany({ where: { userId } });
  await tx.demoSeedRun.deleteMany({ where: { userId } });
  await tx.tag.deleteMany({ where: { userId } });
  await tx.creditCardConfig.deleteMany({ where: { account: { userId } } });
  await tx.financialAccount.deleteMany({ where: { userId } });
  await tx.subcategory.deleteMany({ where: { userId } });
  await tx.category.deleteMany({ where: { userId } });
  await tx.merchant.deleteMany({ where: { userId } });
  await tx.userSettings.deleteMany({ where: { userId } });
  await tx.account.deleteMany({ where: { userId } });
  await tx.session.deleteMany({ where: { userId } });
  await tx.user.deleteMany({ where: { id: userId, email: DEMO_EMAIL } });
}

async function main() {
  const reference = Temporal.PlainDate.from(
    process.env.DEMO_REFERENCE_DATE ?? Temporal.Now.plainDateISO().toString(),
  );
  const monthStarts = [-2, -1, 0].map((offset) =>
    reference.toPlainYearMonth().add({ months: offset }).toPlainDate({ day: 1 }),
  );

  const result = await db.$transaction(async (tx) => {
    await clearDemoScope(tx);

    await tx.user.create({
      data: {
        id: DEMO_USER_ID,
        name: "Usuario Demo",
        email: DEMO_EMAIL,
        emailVerified: true,
        settings: {
          create: { timezone: "America/Mexico_City", antExpenseThresholdMinor: 15000n },
        },
      },
    });

    const accounts = {
      cash: await tx.financialAccount.create({ data: { id: "demo-cash", userId: DEMO_USER_ID, name: "Efectivo", type: AccountType.CASH, openingBalanceMinor: 150000n } }),
      bank: await tx.financialAccount.create({ data: { id: "demo-bank", userId: DEMO_USER_ID, name: "Cuenta principal", type: AccountType.CHECKING, institution: "Banco Demo", lastFour: "1042", openingBalanceMinor: 850000n } }),
      savings: await tx.financialAccount.create({ data: { id: "demo-savings", userId: DEMO_USER_ID, name: "Ahorro", type: AccountType.SAVINGS, institution: "Banco Demo", lastFour: "7781", openingBalanceMinor: 1200000n } }),
      cardA: await tx.financialAccount.create({ data: { id: "demo-card-a", userId: DEMO_USER_ID, name: "Tarjeta Esmeralda", type: AccountType.CREDIT_CARD, institution: "Banco Demo", lastFour: "4242", openingBalanceMinor: -320000n, creditCard: { create: { statementDay: 8, paymentDueDay: 28, creditLimitMinor: 5000000n } } } }),
      cardB: await tx.financialAccount.create({ data: { id: "demo-card-b", userId: DEMO_USER_ID, name: "Tarjeta Ámbar", type: AccountType.CREDIT_CARD, institution: "Banco Demo", lastFour: "1818", openingBalanceMinor: -175000n, creditCard: { create: { statementDay: 20, paymentDueDay: 10, creditLimitMinor: 3000000n } } } }),
    };

    const categoryByName = new Map<string, string>();
    const subcategoryByName = new Map<string, string>();
    for (const [categoryName, subcategories] of catalog) {
      const category = await tx.category.create({
        data: { userId: DEMO_USER_ID, name: categoryName, slug: slug(categoryName), isSystem: true },
      });
      categoryByName.set(categoryName, category.id);
      for (const subcategoryName of subcategories) {
        const subcategory = await tx.subcategory.create({
          data: { userId: DEMO_USER_ID, categoryId: category.id, name: subcategoryName, slug: slug(subcategoryName), isSystem: true },
        });
        subcategoryByName.set(subcategoryName, subcategory.id);
      }
    }

    const merchantByName = new Map<string, string>();
    for (const name of merchantNames) {
      const merchant = await tx.merchant.create({
        data: { userId: DEMO_USER_ID, name, normalizedName: slug(name), isUnspecified: name === "Comercio no especificado" },
      });
      merchantByName.set(name, merchant.id);
    }

    const purchaseTemplates = [
      ["Café", "Café Local", "Gastos hormiga", "Café de conveniencia", 7800n, Necessity.WANT],
      ["Snack", "OXXO", "Gastos hormiga", "Snacks y tiendita", 4600n, Necessity.WANT],
      ["Supermercado", "Supermercado", "Alimentos y salidas", "Supermercado", 138500n, Necessity.NEED],
      ["Cena", "Restaurante Local", "Alimentos y salidas", "Restaurantes", 64900n, Necessity.WANT],
      ["Delivery", "Uber Eats", "Alimentos y salidas", "Delivery", 32900n, Necessity.WANT],
      ["Compra Amazon", "Amazon", "Comercio electrónico", "Amazon", 89900n, Necessity.WANT],
      ["Compra Mercado Libre", "Mercado Libre", "Comercio electrónico", "Mercado Libre", 74500n, Necessity.WANT],
      ["Compra Temu", "Temu", "Comercio electrónico", "Temu", 38900n, Necessity.WANT],
      ["Compra AliExpress", "AliExpress", "Comercio electrónico", "AliExpress", 27700n, Necessity.WANT],
      ["Gasolina", "Gasolinera", "Transporte", "Combustible", 92000n, Necessity.NEED],
      ["Netflix", "Netflix", "Video", "Netflix", 29900n, Necessity.WANT],
      ["Spotify", "Spotify", "Música", "Spotify", 12900n, Necessity.WANT],
      ["Google One", "Google One", "Software, nube e IA", "Google One", 4900n, Necessity.NEED],
      ["Cine", "Cinépolis", "Entretenimiento", "Cine", 41800n, Necessity.WANT],
      ["Medicamentos", "Farmacia", "Salud", "Medicamentos", 35600n, Necessity.NEED],
      ["Electricidad", "CFE", "Servicios", "Electricidad", 68400n, Necessity.NEED],
      ["Internet", "Telmex", "Servicios", "Internet", 59900n, Necessity.NEED],
      ["Libro", "Librería", "Educación", "Libros", 42500n, Necessity.NEED],
      ["Evento", "Ticketmaster", "Entretenimiento", "Eventos", 125000n, Necessity.WANT],
      ["Recarga menor", "OXXO", "Gastos hormiga", "Recargas menores", 10000n, Necessity.NEED],
    ] as const;

    const operationIds: string[] = [];
    let residualPurchaseId = "";
    let secondMsiPurchaseId = "";
    let splitPurchaseId = "";

    for (const [monthIndex, monthStart] of monthStarts.entries()) {
      for (let index = 0; index < 40; index += 1) {
        const day = Math.min(1 + ((index * 3) % 28), monthStart.daysInMonth);
        const civil = monthStart.with({ day });
        const id = `demo-op-${monthIndex + 1}-${String(index + 1).padStart(2, "0")}`;
        operationIds.push(id);

        if (index < 2) {
          const amountMinor = index === 0 ? 3000000n : 450000n;
          await tx.financialOperation.create({
            data: {
              id, userId: DEMO_USER_ID, createdByUserId: DEMO_USER_ID,
              type: OperationType.INCOME, concept: index === 0 ? "Nómina" : "Ingreso adicional",
              amountMinor, civilDate: dbDate(civil), occurredAt: instantAtNoon(civil), postedAt: instantAtNoon(civil),
              movements: { create: { accountId: accounts.bank.id, kind: MovementKind.CASH_IN, amountMinor } },
            },
          });
          continue;
        }

        if (index === 2) {
          const amountMinor = 200000n;
          await tx.financialOperation.create({
            data: {
              id, userId: DEMO_USER_ID, createdByUserId: DEMO_USER_ID,
              type: OperationType.TRANSFER, concept: "Aportación a ahorro", amountMinor,
              civilDate: dbDate(civil), occurredAt: instantAtNoon(civil), postedAt: instantAtNoon(civil),
              movements: { create: [
                { accountId: accounts.bank.id, kind: MovementKind.TRANSFER_OUT, amountMinor: -amountMinor },
                { accountId: accounts.savings.id, kind: MovementKind.TRANSFER_IN, amountMinor },
              ] },
            },
          });
          continue;
        }

        if (index === 3) {
          const amountMinor = 500000n;
          await tx.financialOperation.create({
            data: {
              id, userId: DEMO_USER_ID, createdByUserId: DEMO_USER_ID,
              type: OperationType.CARD_PAYMENT, concept: "Pago de tarjeta", amountMinor,
              civilDate: dbDate(civil), occurredAt: instantAtNoon(civil), postedAt: instantAtNoon(civil),
              movements: { create: [
                { accountId: accounts.bank.id, kind: MovementKind.CASH_OUT, amountMinor: -amountMinor },
                { accountId: accounts.cardA.id, kind: MovementKind.CREDIT_PAYMENT, amountMinor },
              ] },
              payment: { create: {
                id: `demo-payment-${monthIndex + 1}`,
                creditAccountId: accounts.cardA.id, amountMinor, paidAt: instantAtNoon(civil),
              } },
            },
          });
          continue;
        }

        if (monthIndex === 2 && index === 39) {
          const originalOperationId = "demo-op-1-16";
          const amountMinor = 12500n;
          await tx.financialOperation.create({
            data: {
              id, userId: DEMO_USER_ID, createdByUserId: DEMO_USER_ID,
              type: OperationType.REFUND, concept: "Devolución parcial", amountMinor,
              sourceOperationId: originalOperationId, civilDate: dbDate(civil), occurredAt: instantAtNoon(civil), postedAt: instantAtNoon(civil),
              movements: { create: { accountId: accounts.cardA.id, kind: MovementKind.REFUND, amountMinor } },
              refundAsRefund: { create: { originalOperationId, amountMinor } },
            },
          });
          continue;
        }

        const template = purchaseTemplates[(index + monthIndex * 7) % purchaseTemplates.length];
        const [concept, merchantName, categoryName, subcategoryName, templateAmount, necessity] = template;
        const isResidualMsi = monthIndex === 1 && index === 9;
        const isSecondMsi = monthIndex === 2 && index === 18;
        const amountMinor = isResidualMsi ? 100001n : isSecondMsi ? 600000n : templateAmount + BigInt(monthIndex * 1100);
        const account = isResidualMsi || isSecondMsi || index % 3 === 0 ? accounts.cardA : index % 3 === 1 ? accounts.bank : accounts.cash;
        const financingMode = isResidualMsi || isSecondMsi
          ? FinancingMode.MSI
          : account.type === AccountType.CREDIT_CARD
            ? FinancingMode.CREDIT_SINGLE_PAYMENT
            : account.type === AccountType.CASH ? FinancingMode.CASH : FinancingMode.DEBIT;
        const isAntCandidate = amountMinor < 15000n && necessity !== Necessity.NEED;

        await tx.financialOperation.create({
          data: {
            id, userId: DEMO_USER_ID, createdByUserId: DEMO_USER_ID,
            type: OperationType.PURCHASE, concept, amountMinor,
            civilDate: dbDate(civil), occurredAt: instantAtNoon(civil), postedAt: instantAtNoon(civil),
            movements: { create: {
              accountId: account.id,
              kind: account.type === AccountType.CREDIT_CARD ? MovementKind.CREDIT_CHARGE : MovementKind.CASH_OUT,
              amountMinor: -amountMinor,
            } },
            purchaseDetail: { create: {
              categoryId: categoryByName.get(categoryName), subcategoryId: subcategoryByName.get(subcategoryName),
              merchantId: merchantByName.get(merchantName), necessity,
              recurrence: ["Netflix", "Spotify", "Google One"].includes(merchantName) ? RecurrenceKind.RECURRING : RecurrenceKind.ONE_TIME,
              financingMode, classificationPending: false,
              isAntExpenseCandidate: isAntCandidate, antExpenseConfirmed: isAntCandidate ? true : null,
              antExpenseReason: isAntCandidate ? "Compra no esencial menor al umbral configurable de $150.00 MXN." : null,
            } },
          },
        });
        if (isResidualMsi) residualPurchaseId = id;
        if (isSecondMsi) secondMsiPurchaseId = id;
        if (monthIndex === 0 && index === 8) splitPurchaseId = id;
      }
    }

    const residualAmounts = allocateMinorUnits(100001n, 3);
    const residualPlan = await tx.installmentPlan.create({
      data: {
        id: "demo-msi-residual", userId: DEMO_USER_ID, purchaseOperationId: residualPurchaseId,
        creditAccountId: accounts.cardA.id, principalMinor: 100001n, installmentCount: 3,
        firstInstallmentDate: dbDate(monthStarts[1].add({ months: 1 }).with({ day: 28 })),
        installments: { create: residualAmounts.map((principalMinor, index) => ({
          installmentNo: index + 1,
          dueDate: dbDate(monthStarts[1].add({ months: index + 1 }).with({ day: 28 })), principalMinor,
        })) },
      },
      include: { installments: true },
    });

    await tx.installmentPlan.create({
      data: {
        id: "demo-msi-six", userId: DEMO_USER_ID, purchaseOperationId: secondMsiPurchaseId,
        creditAccountId: accounts.cardA.id, principalMinor: 600000n, installmentCount: 6,
        firstInstallmentDate: dbDate(monthStarts[2].add({ months: 1 }).with({ day: 28 })), scheduleEstimated: true,
        installments: { create: allocateMinorUnits(600000n, 6).map((principalMinor, index) => ({
          installmentNo: index + 1,
          dueDate: dbDate(monthStarts[2].add({ months: index + 1 }).with({ day: 28 })), principalMinor,
        })) },
      },
    });

    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: "demo-payment-3" },
    });
    await tx.paymentApplication.create({
      data: {
        userId: DEMO_USER_ID, paymentId: payment.id,
        installmentId: residualPlan.installments[0].id, amountMinor: residualAmounts[0],
      },
    });
    await tx.installment.update({
      where: { id: residualPlan.installments[0].id },
      data: { paidMinor: residualAmounts[0], status: InstallmentStatus.PAID },
    });

    const splitOperation = await tx.financialOperation.findUniqueOrThrow({ where: { id: splitPurchaseId } });
    const firstSplit = splitOperation.amountMinor / 2n;
    await tx.purchaseSplit.createMany({ data: [
      { userId: DEMO_USER_ID, operationId: splitOperation.id, description: "Artículos del hogar", amountMinor: firstSplit, categoryId: categoryByName.get("Vivienda"), subcategoryId: subcategoryByName.get("Mantenimiento") },
      { userId: DEMO_USER_ID, operationId: splitOperation.id, description: "Consumo personal", amountMinor: splitOperation.amountMinor - firstSplit, categoryId: categoryByName.get("Cuidado personal"), subcategoryId: subcategoryByName.get("Higiene") },
    ] });

    const subscriptions = [
      ["Netflix", "Netflix", "Video", "Netflix", 29900n, SubscriptionFrequency.MONTHLY, SubscriptionStatus.ACTIVE],
      ["Spotify", "Spotify", "Música", "Spotify", 12900n, SubscriptionFrequency.MONTHLY, SubscriptionStatus.ACTIVE],
      ["Google One", "Google One", "Software, nube e IA", "Google One", 4900n, SubscriptionFrequency.MONTHLY, SubscriptionStatus.ACTIVE],
      ["Gimnasio anual", "Gimnasio", "Cuidado personal", "Higiene", 480000n, SubscriptionFrequency.ANNUAL, SubscriptionStatus.ACTIVE],
      ["Disney+ cancelado", "Disney+", "Video", "Disney+", 21900n, SubscriptionFrequency.MONTHLY, SubscriptionStatus.CANCELED],
    ] as const;

    for (const [index, subscription] of subscriptions.entries()) {
      const [name, merchantName, categoryName, subcategoryName, amountMinor, frequency, status] = subscription;
      const nextDate = monthStarts[2].add({ months: 1 }).with({ day: Math.min(5 + index * 3, 28) });
      const created = await tx.subscription.create({
        data: {
          id: `demo-sub-${index + 1}`, userId: DEMO_USER_ID, name,
          merchantId: merchantByName.get(merchantName)!, categoryId: categoryByName.get(categoryName)!,
          subcategoryId: subcategoryByName.get(subcategoryName), paymentAccountId: accounts.cardB.id,
          amountMinor, frequency, nextChargeDate: dbDate(nextDate), status,
          canceledAt: status === SubscriptionStatus.CANCELED ? instantAtNoon(monthStarts[1].with({ day: 17 })) : null,
          priceHistory: { create: { amountMinor, effectiveFrom: dbDate(monthStarts[0]) } },
        },
      });
      await tx.subscriptionOccurrence.create({
        data: {
          userId: DEMO_USER_ID, subscriptionId: created.id,
          periodKey: nextDate.toPlainYearMonth().toString(), dueDate: dbDate(nextDate), amountMinor,
          status: status === SubscriptionStatus.CANCELED ? "CANCELED" : "FORECAST",
        },
      });
    }

    await tx.budget.create({
      data: { userId: DEMO_USER_ID, name: "Gasto discrecional", limitMinor: 800000n, startsOn: dbDate(monthStarts[2]), categoryId: categoryByName.get("Entretenimiento") },
    });
    await tx.goal.create({
      data: { userId: DEMO_USER_ID, name: "Fondo de emergencia", targetMinor: 6000000n, contributedMinor: 1200000n, targetDate: dbDate(reference.add({ years: 1 })) },
    });

    const operations = await tx.financialOperation.findMany({ where: { userId: DEMO_USER_ID } });
    const incomeMinor = sumMinor(operations.filter((item) => item.type === OperationType.INCOME).map((item) => item.amountMinor));
    const consumptionMinor = sumMinor(operations.filter((item) => item.type === OperationType.PURCHASE).map((item) => item.amountMinor));
    const refundMinor = sumMinor(operations.filter((item) => item.type === OperationType.REFUND).map((item) => item.amountMinor));
    const controlTotals = {
      incomeMinor: incomeMinor.toString(),
      grossConsumptionMinor: consumptionMinor.toString(),
      refundMinor: refundMinor.toString(),
      netRecognizedConsumptionMinor: (consumptionMinor - refundMinor).toString(),
      msiPrincipalMinor: "700001",
      msiInstallmentsMinor: "700001",
    };

    await tx.demoSeedRun.create({
      data: {
        userId: DEMO_USER_ID, seedKey: SEED_KEY, referenceDate: dbDate(reference),
        operationCount: operations.length, controlTotals,
      },
    });

    return {
      userId: DEMO_USER_ID,
      referenceDate: reference.toString(),
      operations: operations.length,
      accounts: await tx.financialAccount.count({ where: { userId: DEMO_USER_ID } }),
      categories: await tx.category.count({ where: { userId: DEMO_USER_ID } }),
      subcategories: await tx.subcategory.count({ where: { userId: DEMO_USER_ID } }),
      merchants: await tx.merchant.count({ where: { userId: DEMO_USER_ID } }),
      subscriptions: await tx.subscription.count({ where: { userId: DEMO_USER_ID } }),
      installmentPlans: await tx.installmentPlan.count({ where: { userId: DEMO_USER_ID } }),
      installments: await tx.installment.count({ where: { userId: DEMO_USER_ID } }),
      controlTotals,
    };
  }, { timeout: 120_000 });

  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
