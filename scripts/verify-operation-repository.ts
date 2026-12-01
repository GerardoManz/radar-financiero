import "dotenv/config";

import { createBasicFinancialOperation, createCardPaymentOperation, createTransferOperation } from "../src/data/financial-operations";
import { db } from "../src/lib/db";

const ownerId = "verification-operation-owner";
const otherId = "verification-operation-other";

async function cleanup() {
  const userIds = [ownerId, otherId];
  await db.payment.deleteMany({ where: { userId: { in: userIds } } });
  await db.purchaseDetail.deleteMany({ where: { userId: { in: userIds } } });
  await db.accountMovement.deleteMany({ where: { userId: { in: userIds } } });
  await db.financialOperation.deleteMany({ where: { userId: { in: userIds } } });
  await db.idempotencyRecord.deleteMany({ where: { userId: { in: userIds } } });
  await db.creditCardConfig.deleteMany({ where: { userId: { in: userIds } } });
  await db.financialAccount.deleteMany({ where: { userId: { in: userIds } } });
  await db.user.deleteMany({ where: { id: { in: userIds } } });
}

async function verify() {
  await cleanup();
  await db.user.createMany({ data: [
    { id: ownerId, name: "Operation Verification", email: "operation-verification@radar-financiero.local" },
    { id: otherId, name: "Other Verification", email: "operation-other@radar-financiero.local" },
  ] });

  try {
    const bank = await db.financialAccount.create({
      data: { id: "verification-bank", userId: ownerId, name: "Banco", type: "CHECKING" },
    });
    const card = await db.financialAccount.create({
      data: {
        id: "verification-card",
        userId: ownerId,
        name: "Tarjeta",
        type: "CREDIT_CARD",
        lastFour: "4242",
        creditCard: { create: { statementDay: 8, paymentDueDay: 28, creditLimitMinor: 1000000n } },
      },
    });
    const savings = await db.financialAccount.create({
      data: { id: "verification-savings", userId: ownerId, name: "Ahorro", type: "SAVINGS" },
    });
    const foreignAccount = await db.financialAccount.create({
      data: { id: "verification-foreign", userId: otherId, name: "Ajena", type: "CHECKING" },
    });

    const incomeRequest = {
      type: "INCOME" as const,
      concept: "Ingreso sintético",
      amount: "1000.01",
      civilDate: "2026-11-18",
      accountId: bank.id,
    };
    const incomeId = await createBasicFinancialOperation(ownerId, "income-request", incomeRequest);
    const repeatedIncomeId = await createBasicFinancialOperation(ownerId, "income-request", incomeRequest);
    const purchaseId = await createBasicFinancialOperation(ownerId, "purchase-request", {
      type: "PURCHASE",
      concept: "Compra sintética",
      amount: "825.30",
      civilDate: "2026-11-18",
      accountId: card.id,
    });
    const transferRequest = {
      concept: "Transferencia sintética",
      amount: "250.01",
      civilDate: "2026-11-18",
      sourceAccountId: bank.id,
      destinationAccountId: savings.id,
    };
    const transferId = await createTransferOperation(ownerId, "transfer-request", transferRequest);
    const repeatedTransferId = await createTransferOperation(ownerId, "transfer-request", transferRequest);
    const paymentRequest = {
      concept: "Pago sintético",
      amount: "150.50",
      civilDate: "2026-11-18",
      sourceAccountId: bank.id,
      creditAccountId: card.id,
    };
    const paymentId = await createCardPaymentOperation(ownerId, "payment-request", paymentRequest);
    const repeatedPaymentId = await createCardPaymentOperation(ownerId, "payment-request", paymentRequest);

    let foreignAccountRejected = false;
    try {
      await createBasicFinancialOperation(ownerId, "foreign-request", {
        type: "INCOME",
        concept: "Cruce sintético",
        amount: "1",
        civilDate: "2026-11-18",
        accountId: foreignAccount.id,
      });
    } catch {
      foreignAccountRejected = true;
    }

    const [income, purchase, transfer, payment, operationCount] = await Promise.all([
      db.financialOperation.findUniqueOrThrow({ where: { id: incomeId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: purchaseId }, include: { movements: true, purchaseDetail: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: transferId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: paymentId }, include: { movements: true, payment: true } }),
      db.financialOperation.count({ where: { userId: ownerId } }),
    ]);

    if (
      incomeId !== repeatedIncomeId ||
      transferId !== repeatedTransferId ||
      paymentId !== repeatedPaymentId ||
      operationCount !== 4 ||
      income.movements.length !== 1 ||
      income.movements[0].kind !== "CASH_IN" ||
      income.movements[0].amountMinor !== income.amountMinor ||
      purchase.movements.length !== 1 ||
      purchase.movements[0].kind !== "CREDIT_CHARGE" ||
      purchase.movements[0].amountMinor !== -purchase.amountMinor ||
      purchase.purchaseDetail?.financingMode !== "CREDIT_SINGLE_PAYMENT" ||
      transfer.movements.length !== 2 ||
      transfer.movements.reduce((sum, movement) => sum + movement.amountMinor, 0n) !== 0n ||
      !transfer.movements.some((movement) => movement.kind === "TRANSFER_OUT" && movement.accountId === bank.id && movement.amountMinor === -transfer.amountMinor) ||
      !transfer.movements.some((movement) => movement.kind === "TRANSFER_IN" && movement.accountId === savings.id && movement.amountMinor === transfer.amountMinor) ||
      payment.type !== "CARD_PAYMENT" ||
      payment.payment?.creditAccountId !== card.id ||
      payment.payment.amountMinor !== payment.amountMinor ||
      payment.movements.reduce((sum, movement) => sum + movement.amountMinor, 0n) !== 0n ||
      !payment.movements.some((movement) => movement.kind === "CASH_OUT" && movement.accountId === bank.id) ||
      !payment.movements.some((movement) => movement.kind === "CREDIT_PAYMENT" && movement.accountId === card.id) ||
      !foreignAccountRejected
    ) {
      throw new Error("La persistencia de operaciones básicas no cumplió su contrato.");
    }

    console.log(JSON.stringify({
      ok: true,
      incomeReconciled: true,
      creditPurchaseReconciled: true,
      repeatedRequestReused: true,
      transferBalanced: true,
      cardPaymentReconciled: true,
      foreignAccountRejected: true,
    }));
  } finally {
    await cleanup();
  }
}

verify()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "La verificación de operaciones falló.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
