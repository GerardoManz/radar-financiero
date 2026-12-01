import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import {
  AccountType,
  InstallmentStatus,
  MovementKind,
  OperationType,
} from "../src/generated/prisma/enums";
import { sumMinor } from "../src/lib/money";

const DEMO_USER_ID = "demo-user-radar-financiero";
const SEED_KEY = "radar-demo-v1";
const connectionString = process.env.DATABASE_URL;

const EXPECTED_COUNTS = {
  accounts: 5,
  creditCards: 2,
  categories: 15,
  subcategories: 64,
  merchants: 25,
  operations: 120,
  movements: 126,
  purchaseDetails: 107,
  incomeOperations: 6,
  purchaseOperations: 107,
  transferOperations: 3,
  cardPaymentOperations: 3,
  refundOperations: 1,
  splitPurchases: 1,
  splits: 2,
  installmentPlans: 2,
  installments: 9,
  payments: 3,
  paymentApplications: 1,
  refunds: 1,
  subscriptions: 5,
  subscriptionPrices: 5,
  subscriptionOccurrences: 5,
  budgets: 1,
  goals: 1,
} as const;

const EXPECTED_CONTROL_TOTALS = {
  incomeMinor: "10350000",
  grossConsumptionMinor: "6111601",
  refundMinor: "12500",
  netRecognizedConsumptionMinor: "6099101",
  msiPrincipalMinor: "700001",
  msiInstallmentsMinor: "700001",
} as const;

if (!connectionString) throw new Error("DATABASE_URL es obligatoria.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function verify() {
  const [
    accounts,
    creditCards,
    categories,
    subcategories,
    merchants,
    subscriptions,
    subscriptionPrices,
    subscriptionOccurrences,
    budgets,
    goals,
    splits,
    applications,
    operations,
    plans,
    payments,
    refunds,
    splitPurchases,
    seedRun,
  ] = await Promise.all([
    db.financialAccount.count({ where: { userId: DEMO_USER_ID } }),
    db.creditCardConfig.count({ where: { userId: DEMO_USER_ID } }),
    db.category.count({ where: { userId: DEMO_USER_ID } }),
    db.subcategory.count({ where: { userId: DEMO_USER_ID } }),
    db.merchant.count({ where: { userId: DEMO_USER_ID } }),
    db.subscription.count({ where: { userId: DEMO_USER_ID } }),
    db.subscriptionPrice.count({ where: { userId: DEMO_USER_ID } }),
    db.subscriptionOccurrence.count({ where: { userId: DEMO_USER_ID } }),
    db.budget.count({ where: { userId: DEMO_USER_ID } }),
    db.goal.count({ where: { userId: DEMO_USER_ID } }),
    db.purchaseSplit.count({ where: { userId: DEMO_USER_ID } }),
    db.paymentApplication.count({ where: { userId: DEMO_USER_ID } }),
    db.financialOperation.findMany({
      where: { userId: DEMO_USER_ID },
      include: { movements: { include: { account: true } }, purchaseDetail: true },
    }),
    db.installmentPlan.findMany({
      where: { userId: DEMO_USER_ID },
      include: {
        purchaseOperation: { include: { movements: true } },
        installments: {
          orderBy: { installmentNo: "asc" },
          include: { applications: true },
        },
      },
    }),
    db.payment.findMany({
      where: { userId: DEMO_USER_ID },
      include: { operation: { include: { movements: true } }, applications: true },
    }),
    db.refund.findMany({
      where: { userId: DEMO_USER_ID },
      include: {
        originalOperation: { include: { movements: true } },
        refundOperation: { include: { movements: true } },
      },
    }),
    db.purchaseDetail.findMany({
      where: { userId: DEMO_USER_ID, splits: { some: {} } },
      include: { operation: true, splits: true },
    }),
    db.demoSeedRun.findUnique({
      where: { userId_seedKey: { userId: DEMO_USER_ID, seedKey: SEED_KEY } },
    }),
  ]);

  const errors: string[] = [];
  const expectCount = (label: keyof typeof EXPECTED_COUNTS, actual: number) => {
    const expected = EXPECTED_COUNTS[label];
    if (actual !== expected) errors.push(`${label}: se esperaban ${expected}; hay ${actual}.`);
  };

  expectCount("accounts", accounts);
  expectCount("creditCards", creditCards);
  expectCount("categories", categories);
  expectCount("subcategories", subcategories);
  expectCount("merchants", merchants);
  expectCount("subscriptions", subscriptions);
  expectCount("subscriptionPrices", subscriptionPrices);
  expectCount("subscriptionOccurrences", subscriptionOccurrences);
  expectCount("budgets", budgets);
  expectCount("goals", goals);
  expectCount("splits", splits);
  expectCount("paymentApplications", applications);
  expectCount("operations", operations.length);
  expectCount("movements", operations.reduce((total, item) => total + item.movements.length, 0));
  expectCount("purchaseDetails", operations.filter((item) => item.purchaseDetail !== null).length);
  expectCount("installmentPlans", plans.length);
  expectCount("installments", plans.reduce((total, plan) => total + plan.installments.length, 0));
  expectCount("payments", payments.length);
  expectCount("refunds", refunds.length);
  expectCount("splitPurchases", splitPurchases.length);

  const countType = (type: OperationType) => operations.filter((item) => item.type === type).length;
  expectCount("incomeOperations", countType(OperationType.INCOME));
  expectCount("purchaseOperations", countType(OperationType.PURCHASE));
  expectCount("transferOperations", countType(OperationType.TRANSFER));
  expectCount("cardPaymentOperations", countType(OperationType.CARD_PAYMENT));
  expectCount("refundOperations", countType(OperationType.REFUND));

  for (const operation of operations) {
    const movement = operation.movements[0];
    const allOwned = operation.movements.every((item) => item.userId === operation.userId);
    const allSameCurrency = operation.movements.every((item) => item.currency === operation.currency);
    if (!allOwned) errors.push(`La operación ${operation.id} contiene movimientos de otro usuario.`);
    if (!allSameCurrency) errors.push(`La operación ${operation.id} mezcla monedas.`);

    if (operation.type === OperationType.INCOME) {
      if (operation.movements.length !== 1 || movement.kind !== MovementKind.CASH_IN || movement.amountMinor !== operation.amountMinor || movement.account.type === AccountType.CREDIT_CARD) {
        errors.push(`El ingreso ${operation.id} no concilia con su movimiento.`);
      }
    } else if (operation.type === OperationType.PURCHASE) {
      const validKind = movement?.kind === MovementKind.CASH_OUT || movement?.kind === MovementKind.CREDIT_CHARGE;
      const validAccount = movement?.kind === MovementKind.CREDIT_CHARGE
        ? movement.account.type === AccountType.CREDIT_CARD
        : movement?.account.type !== AccountType.CREDIT_CARD;
      if (operation.movements.length !== 1 || !validKind || !validAccount || movement.amountMinor !== -operation.amountMinor || !operation.purchaseDetail) {
        errors.push(`La compra ${operation.id} no concilia con su movimiento y detalle.`);
      }
    } else if (operation.type === OperationType.TRANSFER) {
      const outgoing = operation.movements.find((item) => item.kind === MovementKind.TRANSFER_OUT);
      const incoming = operation.movements.find((item) => item.kind === MovementKind.TRANSFER_IN);
      if (operation.movements.length !== 2 || outgoing?.amountMinor !== -operation.amountMinor || incoming?.amountMinor !== operation.amountMinor || outgoing.accountId === incoming.accountId) {
        errors.push(`La transferencia ${operation.id} no conserva exactamente el importe.`);
      }
    } else if (operation.type === OperationType.CARD_PAYMENT) {
      const cashOut = operation.movements.find((item) => item.kind === MovementKind.CASH_OUT);
      const creditPayment = operation.movements.find((item) => item.kind === MovementKind.CREDIT_PAYMENT);
      if (operation.movements.length !== 2 || cashOut?.amountMinor !== -operation.amountMinor || creditPayment?.amountMinor !== operation.amountMinor || cashOut.account.type === AccountType.CREDIT_CARD || creditPayment.account.type !== AccountType.CREDIT_CARD) {
        errors.push(`El pago ${operation.id} no concilia efectivo y deuda.`);
      }
    } else if (operation.type === OperationType.REFUND) {
      if (operation.movements.length !== 1 || movement.kind !== MovementKind.REFUND || movement.amountMinor !== operation.amountMinor) {
        errors.push(`La devolución ${operation.id} no concilia con su movimiento.`);
      }
    } else {
      errors.push(`La operación ${operation.id} usa un tipo no esperado por el seed.`);
    }
  }

  for (const plan of plans) {
    const installmentTotal = sumMinor(plan.installments.map((item) => item.principalMinor));
    const purchaseMovement = plan.purchaseOperation.movements[0];
    if (plan.installments.length !== plan.installmentCount || installmentTotal !== plan.principalMinor || plan.purchaseOperation.amountMinor !== plan.principalMinor) {
      errors.push(`El plan ${plan.id} no concilia principal, compra y cuotas.`);
    }
    if (plan.purchaseOperation.type !== OperationType.PURCHASE || plan.purchaseOperation.movements.length !== 1 || purchaseMovement?.kind !== MovementKind.CREDIT_CHARGE || purchaseMovement.accountId !== plan.creditAccountId) {
      errors.push(`El plan ${plan.id} no está respaldado por un cargo de crédito válido.`);
    }

    for (const [index, installment] of plan.installments.entries()) {
      const applied = sumMinor(installment.applications.map((item) => item.amountMinor));
      const expectedStatus = applied === 0n
        ? InstallmentStatus.SCHEDULED
        : applied === installment.principalMinor
          ? InstallmentStatus.PAID
          : InstallmentStatus.PARTIALLY_PAID;
      if (installment.installmentNo !== index + 1 || applied !== installment.paidMinor || applied > installment.principalMinor || installment.status !== expectedStatus) {
        errors.push(`La cuota ${installment.id} no concilia aplicaciones, saldo y estado.`);
      }
    }
  }

  for (const payment of payments) {
    const applied = sumMinor(payment.applications.map((item) => item.amountMinor));
    const creditMovement = payment.operation.movements.find((item) => item.kind === MovementKind.CREDIT_PAYMENT);
    if (payment.operation.type !== OperationType.CARD_PAYMENT || payment.operation.amountMinor !== payment.amountMinor || applied > payment.amountMinor || creditMovement?.accountId !== payment.creditAccountId) {
      errors.push(`La entidad de pago ${payment.id} no concilia con su operación.`);
    }
  }

  const refundedByOperation = new Map<string, bigint>();
  for (const refund of refunds) {
    const originalMovement = refund.originalOperation.movements[0];
    const refundMovement = refund.refundOperation.movements[0];
    const accumulated = (refundedByOperation.get(refund.originalOperationId) ?? 0n) + refund.amountMinor;
    refundedByOperation.set(refund.originalOperationId, accumulated);
    if (refund.originalOperation.type !== OperationType.PURCHASE || refund.refundOperation.type !== OperationType.REFUND || refund.refundOperation.sourceOperationId !== refund.originalOperationId || refund.refundOperation.amountMinor !== refund.amountMinor || accumulated > refund.originalOperation.amountMinor || originalMovement?.accountId !== refundMovement?.accountId) {
      errors.push(`La devolución ${refund.id} no concilia con su compra original.`);
    }
  }

  for (const purchase of splitPurchases) {
    const total = sumMinor(purchase.splits.map((item) => item.amountMinor));
    if (purchase.operation.type !== OperationType.PURCHASE || purchase.splits.length !== EXPECTED_COUNTS.splits || total !== purchase.operation.amountMinor) {
      errors.push(`El desglose ${purchase.operationId} no concilia.`);
    }
  }

  const incomeMinor = sumMinor(operations.filter((item) => item.type === OperationType.INCOME).map((item) => item.amountMinor));
  const grossConsumptionMinor = sumMinor(operations.filter((item) => item.type === OperationType.PURCHASE).map((item) => item.amountMinor));
  const refundMinor = sumMinor(operations.filter((item) => item.type === OperationType.REFUND).map((item) => item.amountMinor));
  const msiPrincipalMinor = sumMinor(plans.map((plan) => plan.principalMinor));
  const msiInstallmentsMinor = sumMinor(plans.flatMap((plan) => plan.installments.map((item) => item.principalMinor)));
  const actualControlTotals = {
    incomeMinor: incomeMinor.toString(),
    grossConsumptionMinor: grossConsumptionMinor.toString(),
    refundMinor: refundMinor.toString(),
    netRecognizedConsumptionMinor: (grossConsumptionMinor - refundMinor).toString(),
    msiPrincipalMinor: msiPrincipalMinor.toString(),
    msiInstallmentsMinor: msiInstallmentsMinor.toString(),
  };

  if (!seedRun || seedRun.operationCount !== EXPECTED_COUNTS.operations) {
    errors.push("El resumen del seed no contiene el conteo esperado.");
  } else {
    const storedTotals = seedRun.controlTotals;
    const validObject = typeof storedTotals === "object" && storedTotals !== null && !Array.isArray(storedTotals);
    const storedRecord = validObject ? storedTotals as Record<string, unknown> : {};
    const expectedKeys = Object.keys(EXPECTED_CONTROL_TOTALS);
    if (Object.keys(storedRecord).length !== expectedKeys.length || expectedKeys.some((key) => storedRecord[key] !== actualControlTotals[key as keyof typeof actualControlTotals] || storedRecord[key] !== EXPECTED_CONTROL_TOTALS[key as keyof typeof EXPECTED_CONTROL_TOTALS])) {
      errors.push("Los totales de control persistidos no coinciden con los datos recalculados.");
    }
  }

  if (errors.length > 0) throw new Error(errors.join("\n"));

  await verifyOwnershipIsolation();
  await verifyDatabaseInvariants();

  console.log(JSON.stringify({
    ok: true,
    operationCount: operations.length,
    accounts,
    installmentPlans: plans.length,
    balancedTransfers: countType(OperationType.TRANSFER),
    reconciledPayments: payments.length,
    reconciledRefunds: refunds.length,
    ownershipIsolation: true,
    databaseInvariants: true,
  }, null, 2));
}

async function expectConstraintRejection(
  label: string,
  userId: string,
  action: (tx: Prisma.TransactionClient) => Promise<void>,
) {
  try {
    await db.$transaction(action);
  } catch {
    return;
  }

  await db.$transaction(async (tx) => {
    await tx.accountMovement.deleteMany({ where: { userId } });
    await tx.financialOperation.deleteMany({ where: { userId } });
    await tx.creditCardConfig.deleteMany({ where: { userId } });
    await tx.financialAccount.deleteMany({ where: { userId } });
    await tx.user.deleteMany({ where: { id: userId } });
  });
  throw new Error(`La base aceptó una invariante inválida: ${label}.`);
}

async function verifyDatabaseInvariants() {
  await expectConstraintRejection("movimiento con signo incompatible", "verification-invalid-sign", async (tx) => {
    const userId = "verification-invalid-sign";
    await tx.user.create({ data: { id: userId, name: "Invalid Sign", email: "invalid-sign@radar-financiero.local" } });
    const account = await tx.financialAccount.create({ data: { userId, name: "Banco", type: "CHECKING" } });
    const operation = await tx.financialOperation.create({
      data: {
        userId,
        createdByUserId: userId,
        type: "INCOME",
        concept: "Invalid sign",
        amountMinor: 1n,
        occurredAt: new Date("2026-01-01T12:00:00.000Z"),
        civilDate: new Date("2026-01-01T00:00:00.000Z"),
      },
    });
    await tx.accountMovement.create({
      data: { userId, operationId: operation.id, accountId: account.id, kind: "CASH_IN", amountMinor: -1n },
    });
  });

  await expectConstraintRejection("movimiento sin efecto", "verification-zero-movement", async (tx) => {
    const userId = "verification-zero-movement";
    await tx.user.create({ data: { id: userId, name: "Zero Movement", email: "zero-movement@radar-financiero.local" } });
    const account = await tx.financialAccount.create({ data: { userId, name: "Banco", type: "CHECKING" } });
    const operation = await tx.financialOperation.create({
      data: {
        userId,
        createdByUserId: userId,
        type: "RECONCILIATION_ADJUSTMENT",
        concept: "Zero movement",
        amountMinor: 1n,
        occurredAt: new Date("2026-01-01T12:00:00.000Z"),
        civilDate: new Date("2026-01-01T00:00:00.000Z"),
      },
    });
    await tx.accountMovement.create({
      data: { userId, operationId: operation.id, accountId: account.id, kind: "ADJUSTMENT", amountMinor: 0n },
    });
  });

  await expectConstraintRejection("configuración de tarjeta en cuenta bancaria", "verification-invalid-card", async (tx) => {
    const userId = "verification-invalid-card";
    await tx.user.create({ data: { id: userId, name: "Invalid Card", email: "invalid-card@radar-financiero.local" } });
    const account = await tx.financialAccount.create({ data: { userId, name: "Banco", type: "CHECKING" } });
    await tx.creditCardConfig.create({
      data: { userId, accountId: account.id, statementDay: 8, paymentDueDay: 28, creditLimitMinor: 100_000n },
    });
  });

  await expectConstraintRejection("transferencia no balanceada", "verification-invalid-transfer", async (tx) => {
    const userId = "verification-invalid-transfer";
    await tx.user.create({ data: { id: userId, name: "Invalid Transfer", email: "invalid-transfer@radar-financiero.local" } });
    const source = await tx.financialAccount.create({ data: { userId, name: "Origen", type: "CHECKING" } });
    await tx.financialAccount.create({ data: { userId, name: "Destino", type: "SAVINGS" } });
    await tx.financialOperation.create({
      data: {
        userId,
        createdByUserId: userId,
        type: "TRANSFER",
        concept: "Invalid transfer",
        amountMinor: 100n,
        occurredAt: new Date("2026-01-01T12:00:00.000Z"),
        civilDate: new Date("2026-01-01T00:00:00.000Z"),
        movements: { create: { accountId: source.id, kind: "TRANSFER_OUT", amountMinor: -100n } },
      },
    });
  });

  await expectConstraintRejection("pago de tarjeta no balanceado", "verification-invalid-payment", async (tx) => {
    const userId = "verification-invalid-payment";
    await tx.user.create({ data: { id: userId, name: "Invalid Payment", email: "invalid-payment@radar-financiero.local" } });
    const source = await tx.financialAccount.create({ data: { userId, name: "Banco", type: "CHECKING" } });
    await tx.financialAccount.create({
      data: {
        userId,
        name: "Tarjeta",
        type: "CREDIT_CARD",
        lastFour: "4242",
        creditCard: { create: { statementDay: 8, paymentDueDay: 28, creditLimitMinor: 100_000n } },
      },
    });
    await tx.financialOperation.create({
      data: {
        userId,
        createdByUserId: userId,
        type: "CARD_PAYMENT",
        concept: "Invalid payment",
        amountMinor: 100n,
        occurredAt: new Date("2026-01-01T12:00:00.000Z"),
        civilDate: new Date("2026-01-01T00:00:00.000Z"),
        movements: { create: { accountId: source.id, kind: "CASH_OUT", amountMinor: -100n } },
      },
    });
  });
}

async function verifyOwnershipIsolation() {
  const ownerA = "verification-owner-a";
  const ownerB = "verification-owner-b";
  let rejectedByOwnershipConstraint = false;

  try {
    await db.$transaction(async (tx) => {
      await tx.user.createMany({ data: [
        { id: ownerA, name: "Verification A", email: "verification-a@radar-financiero.local" },
        { id: ownerB, name: "Verification B", email: "verification-b@radar-financiero.local" },
      ] });
      const category = await tx.category.create({
        data: { userId: ownerA, name: "Verification", slug: "verification" },
      });
      const operation = await tx.financialOperation.create({
        data: {
          id: "verification-operation-b",
          userId: ownerB,
          createdByUserId: ownerB,
          type: OperationType.PURCHASE,
          concept: "Synthetic ownership check",
          amountMinor: 1n,
          occurredAt: new Date("2026-01-01T12:00:00.000Z"),
          civilDate: new Date("2026-01-01T00:00:00.000Z"),
        },
      });

      await tx.purchaseDetail.create({
        data: {
          operationId: operation.id,
          userId: ownerB,
          categoryId: category.id,
        },
      });
    });
  } catch (error) {
    rejectedByOwnershipConstraint =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
  }

  if (!rejectedByOwnershipConstraint) {
    throw new Error("La base no rechazó una relación financiera entre usuarios distintos.");
  }

  const leftovers = await db.user.count({ where: { id: { in: [ownerA, ownerB] } } });
  if (leftovers !== 0) {
    throw new Error("La verificación de propiedad dejó datos sintéticos persistidos.");
  }
}

verify()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "La verificación falló.");
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
