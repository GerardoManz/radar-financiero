import "dotenv/config";

import {
  createBasicFinancialOperation,
  createCardPaymentOperation,
  createTransferOperation,
  replaceFinancialOperation,
  reverseFinancialOperation,
  voidFinancialOperation,
} from "../src/data/financial-operations";
import { db } from "../src/lib/db";
import { hashCanonicalRequest, idempotencyExpiresAt } from "../src/lib/idempotency";
import { decimalToMinor } from "../src/lib/money";

const ownerId = "verification-operation-owner";
const otherId = "verification-operation-other";

async function cleanup() {
  const userIds = [ownerId, otherId];
  await db.$transaction(async (tx) => {
    await tx.auditEvent.deleteMany({ where: { userId: { in: userIds } } });
    await tx.paymentApplication.deleteMany({ where: { userId: { in: userIds } } });
    await tx.payment.deleteMany({ where: { userId: { in: userIds } } });
    await tx.installment.deleteMany({ where: { userId: { in: userIds } } });
    await tx.installmentPlan.deleteMany({ where: { userId: { in: userIds } } });
    await tx.refund.deleteMany({ where: { userId: { in: userIds } } });
    await tx.purchaseSplit.deleteMany({ where: { userId: { in: userIds } } });
    await tx.purchaseDetail.deleteMany({ where: { userId: { in: userIds } } });
    await tx.accountMovement.deleteMany({ where: { userId: { in: userIds } } });
    await tx.monthlyCloseOperation.deleteMany({ where: { userId: { in: userIds } } });
    await tx.monthlyClose.deleteMany({ where: { userId: { in: userIds } } });
    await tx.financialOperation.deleteMany({ where: { userId: { in: userIds } } });
    await tx.idempotencyRecord.deleteMany({ where: { userId: { in: userIds } } });
    await tx.creditCardConfig.deleteMany({ where: { userId: { in: userIds } } });
    await tx.financialAccount.deleteMany({ where: { userId: { in: userIds } } });
    await tx.merchant.deleteMany({ where: { userId: { in: userIds } } });
    await tx.category.deleteMany({ where: { userId: { in: userIds } } });
    await tx.user.deleteMany({ where: { id: { in: userIds } } });
  });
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
    const repeatedIncomeId = await createBasicFinancialOperation(ownerId, "income-request", {
      ...incomeRequest,
      concept: " Ingreso sintético ",
      amount: "1000.010",
    });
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
    const concurrentRequest = {
      type: "INCOME" as const,
      concept: "Ingreso concurrente",
      amount: "25.01",
      civilDate: "2026-11-18",
      accountId: bank.id,
    };
    const [concurrentFirstId, concurrentSecondId] = await Promise.all([
      createBasicFinancialOperation(ownerId, "concurrent-request", concurrentRequest),
      createBasicFinancialOperation(ownerId, "concurrent-request", concurrentRequest),
    ]);
    const expiredFirstId = await createBasicFinancialOperation(ownerId, "expired-request", {
      ...concurrentRequest,
      concept: "Solicitud expirada original",
    });
    await db.idempotencyRecord.update({
      where: {
        userId_scope_key: {
          userId: ownerId,
          scope: "financial-operation:create",
          key: "expired-request",
        },
      },
      data: { expiresAt: new Date("2020-01-01T00:00:00.000Z") },
    });
    const expiredSecondId = await createBasicFinancialOperation(ownerId, "expired-request", {
      ...concurrentRequest,
      concept: "Solicitud reutilizada después de expirar",
      amount: "30",
    });
    const failedRequest = {
      ...concurrentRequest,
      concept: "Solicitud fallida recuperable",
      amount: "40",
    };
    await db.idempotencyRecord.create({
      data: {
        userId: ownerId,
        scope: "financial-operation:create",
        key: "failed-request",
        requestHash: canonicalBasicOperationHash(failedRequest, "CHECKING"),
        status: "FAILED",
        expiresAt: idempotencyExpiresAt(),
      },
    });
    const recoveredFailedId = await createBasicFinancialOperation(ownerId, "failed-request", failedRequest);
    const processingRequest = {
      ...concurrentRequest,
      concept: "Solicitud todavía en proceso",
      amount: "50",
    };
    await db.idempotencyRecord.create({
      data: {
        userId: ownerId,
        scope: "financial-operation:create",
        key: "processing-request",
        requestHash: canonicalBasicOperationHash(processingRequest, "CHECKING"),
        expiresAt: idempotencyExpiresAt(),
      },
    });
    let processingRequestRejected = false;
    try {
      await createBasicFinancialOperation(ownerId, "processing-request", processingRequest);
    } catch {
      processingRequestRejected = true;
    }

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

    const [income, purchase, transfer, payment, operationCount, auditEvents, idempotencyRecords] = await Promise.all([
      db.financialOperation.findUniqueOrThrow({ where: { id: incomeId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: purchaseId }, include: { movements: true, purchaseDetail: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: transferId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: paymentId }, include: { movements: true, payment: true } }),
      db.financialOperation.count({ where: { userId: ownerId } }),
      db.auditEvent.findMany({ where: { userId: ownerId }, orderBy: { occurredAt: "asc" } }),
      db.idempotencyRecord.findMany({ where: { userId: ownerId } }),
    ]);

    if (
      incomeId !== repeatedIncomeId ||
      transferId !== repeatedTransferId ||
      paymentId !== repeatedPaymentId ||
      concurrentFirstId !== concurrentSecondId ||
      expiredFirstId === expiredSecondId ||
      !recoveredFailedId ||
      !processingRequestRejected ||
      operationCount !== 8 ||
      auditEvents.length !== 8 ||
      idempotencyRecords.length !== 8 ||
      idempotencyRecords.filter((record) => record.status === "COMPLETED").length !== 7 ||
      idempotencyRecords.filter((record) => record.status === "PROCESSING").length !== 1 ||
      idempotencyRecords.some((record) => !record.expiresAt || record.expiresAt <= record.createdAt) ||
      auditEvents.some((event) =>
        event.actorUserId !== ownerId ||
        event.entityType !== "FinancialOperation" ||
        event.action !== "CREATE" ||
        event.operationId !== event.entityId
      ) ||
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

    const reversalId = await reverseFinancialOperation(ownerId, "reverse-purchase", purchaseId);
    const repeatedReversalId = await reverseFinancialOperation(ownerId, "reverse-purchase", purchaseId);

    let doubleReverseRejected = false;
    try {
      await reverseFinancialOperation(ownerId, "reverse-purchase-again", purchaseId);
    } catch {
      doubleReverseRejected = true;
    }

    const paymentReversalId = await reverseFinancialOperation(ownerId, "reverse-payment", paymentId);

    const raceResults = await Promise.allSettled([
      reverseFinancialOperation(ownerId, "reverse-race-a", transferId),
      reverseFinancialOperation(ownerId, "reverse-race-b", transferId),
    ]);
    const raceSucceeded = raceResults.filter((result) => result.status === "fulfilled");

    const foreignOperationId = await createBasicFinancialOperation(otherId, "foreign-owner-operation", {
      type: "INCOME",
      concept: "Operación ajena",
      amount: "12.34",
      civilDate: "2026-11-18",
      accountId: foreignAccount.id,
    });
    let foreignReverseRejected = false;
    try {
      await reverseFinancialOperation(ownerId, "reverse-foreign", foreignOperationId);
    } catch {
      foreignReverseRejected = true;
    }

    const pendingId = (
      await db.financialOperation.create({
        data: {
          userId: ownerId,
          createdByUserId: ownerId,
          type: "INCOME",
          concept: "Pendiente sintético",
          amountMinor: 777n,
          occurredAt: new Date(),
          postedAt: null,
          status: "PENDING",
          civilDate: new Date("2026-11-20T12:00:00.000Z"),
          movements: { create: [{ accountId: bank.id, kind: "CASH_IN", amountMinor: 777n }] },
        },
      })
    ).id;
    await voidFinancialOperation(ownerId, "void-pending", pendingId);
    let doubleVoidRejected = false;
    try {
      await voidFinancialOperation(ownerId, "void-pending-again", pendingId);
    } catch {
      doubleVoidRejected = true;
    }
    let voidPostedRejected = false;
    try {
      await voidFinancialOperation(ownerId, "void-income", incomeId);
    } catch {
      voidPostedRejected = true;
    }

    const replacementId = await replaceFinancialOperation(ownerId, "replace-purchase", purchaseId, {
      kind: "basic",
      request: {
        type: "INCOME",
        concept: "Reemplazo sintético",
        amount: "900.00",
        civilDate: "2026-11-19",
        accountId: bank.id,
      },
    });
    let secondReplacementRejected = false;
    try {
      await replaceFinancialOperation(ownerId, "replace-purchase-again", purchaseId, {
        kind: "basic",
        request: {
          type: "INCOME",
          concept: "Reemplazo duplicado",
          amount: "1.00",
          civilDate: "2026-11-19",
          accountId: bank.id,
        },
      });
    } catch {
      secondReplacementRejected = true;
    }

    const directReplacementId = await replaceFinancialOperation(ownerId, "replace-income", incomeId, {
      kind: "basic",
      request: {
        type: "PURCHASE",
        concept: "Reemplazo directo",
        amount: "55.55",
        civilDate: "2026-11-19",
        accountId: card.id,
      },
    });

    const closedPaymentId = await createCardPaymentOperation(ownerId, "closed-payment-request", {
      concept: "Pago de periodo cerrado",
      amount: "60.00",
      civilDate: "2026-11-18",
      sourceAccountId: bank.id,
      creditAccountId: card.id,
    });
    const close = await db.monthlyClose.create({
      data: {
        userId: ownerId,
        periodKey: "2026-11",
        version: 1,
        rulesVersion: "verification",
        snapshot: {},
        closedByUserId: ownerId,
      },
    });
    await db.monthlyCloseOperation.create({
      data: { closeId: close.id, operationId: closedPaymentId, userId: ownerId, snapshot: {} },
    });
    let closedReverseRejected = false;
    try {
      await reverseFinancialOperation(ownerId, "reverse-closed", closedPaymentId);
    } catch {
      closedReverseRejected = true;
    }
    let closedReplaceRejected = false;
    try {
      await replaceFinancialOperation(ownerId, "replace-closed", closedPaymentId, {
        kind: "basic",
        request: {
          type: "INCOME",
          concept: "Reemplazo de periodo cerrado",
          amount: "1.00",
          civilDate: "2026-11-19",
          accountId: bank.id,
        },
      });
    } catch {
      closedReplaceRejected = true;
    }

    const [
      purchaseAfter,
      paymentAfter,
      paymentReversal,
      transferAfter,
      transferReversal,
      incomeAfter,
      directReversal,
      replacement,
      directReplacement,
      pendingAfter,
      reversalRow,
      ownerAudits,
      ownerOperations,
    ] = await Promise.all([
      db.financialOperation.findUniqueOrThrow({ where: { id: purchaseId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: paymentId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: paymentReversalId }, include: { movements: true } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: transferId }, include: { movements: true } }),
      db.financialOperation.findFirstOrThrow({
        where: { userId: ownerId, type: "REVERSAL", sourceOperationId: transferId },
        include: { movements: true },
      }),
      db.financialOperation.findUniqueOrThrow({ where: { id: incomeId } }),
      db.financialOperation.findFirstOrThrow({
        where: { userId: ownerId, type: "REVERSAL", sourceOperationId: incomeId },
        include: { movements: true },
      }),
      db.financialOperation.findUniqueOrThrow({ where: { id: replacementId } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: directReplacementId } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: pendingId } }),
      db.financialOperation.findUniqueOrThrow({ where: { id: reversalId }, include: { movements: true } }),
      db.auditEvent.findMany({ where: { userId: ownerId }, orderBy: { occurredAt: "asc" } }),
      db.financialOperation.findMany({ where: { userId: ownerId } }),
    ]);

    if (
      reversalId !== repeatedReversalId ||
      !doubleReverseRejected ||
      !foreignReverseRejected ||
      raceSucceeded.length !== 1 ||
      !doubleVoidRejected ||
      !voidPostedRejected ||
      !secondReplacementRejected ||
      !closedReverseRejected ||
      !closedReplaceRejected ||
      reversalRow.type !== "REVERSAL" ||
      reversalRow.sourceOperationId !== purchaseId ||
      reversalRow.movements.length !== 1 ||
      reversalRow.movements[0].kind !== "CREDIT_PAYMENT" ||
      reversalRow.movements[0].amountMinor !== 82530n ||
      purchaseAfter.status !== "REVERSED" ||
      purchaseAfter.movements[0].kind !== "CREDIT_CHARGE" ||
      paymentAfter.status !== "REVERSED" ||
      paymentReversal.type !== "REVERSAL" ||
      paymentReversal.sourceOperationId !== paymentId ||
      paymentReversal.movements.length !== 2 ||
      paymentReversal.movements.reduce((sum, movement) => sum + movement.amountMinor, 0n) !== 0n ||
      !paymentReversal.movements.some((movement) => movement.kind === "CASH_IN" && movement.accountId === bank.id) ||
      !paymentReversal.movements.some((movement) => movement.kind === "CREDIT_CHARGE" && movement.accountId === card.id) ||
      transferAfter.status !== "REVERSED" ||
      transferReversal.movements.length !== 2 ||
      !transferReversal.movements.some((movement) => movement.kind === "TRANSFER_IN" && movement.accountId === bank.id && movement.amountMinor === transferAfter.amountMinor) ||
      !transferReversal.movements.some((movement) => movement.kind === "TRANSFER_OUT" && movement.accountId === savings.id && movement.amountMinor === -transferAfter.amountMinor) ||
      incomeAfter.status !== "REVERSED" ||
      directReversal.movements.length !== 1 ||
      directReversal.movements[0].kind !== "CASH_OUT" ||
      directReversal.movements[0].amountMinor !== -100001n ||
      replacement.type !== "INCOME" ||
      replacement.sourceOperationId !== purchaseId ||
      replacement.amountMinor !== 90000n ||
      directReplacement.type !== "PURCHASE" ||
      directReplacement.sourceOperationId !== incomeId ||
      directReplacement.amountMinor !== 5555n ||
      pendingAfter.status !== "VOIDED" ||
      ownerAudits.some((event) =>
        event.entityType !== "FinancialOperation" ||
        event.operationId !== event.entityId ||
        (event.action !== "CREATE" && event.action !== "UPDATE")
      ) ||
      ownerAudits.filter((event) => event.action === "UPDATE").length !== 5 ||
      ownerOperations.length !== 16
    ) {
      throw new Error("La persistencia de reversos, anulaciones y reemplazos no cumplió su contrato.");
    }

    console.log(JSON.stringify({
      ok: true,
      incomeReconciled: true,
      creditPurchaseReconciled: true,
      repeatedRequestReused: true,
      canonicalEquivalentRequestReused: true,
      concurrentRequestReused: true,
      expiredKeyReused: true,
      failedRequestRetried: true,
      processingRequestRejected: true,
      idempotencyExpires: true,
      transferBalanced: true,
      cardPaymentReconciled: true,
      mutationsAuditedOnce: true,
      foreignAccountRejected: true,
      reversalIdempotent: true,
      doubleReverseRejected: true,
      reversalAsUnit: true,
      concurrentReversalSingleWinner: true,
      foreignOperationRejected: true,
      pendingOperationVoided: true,
      doubleVoidRejected: true,
      postedVoidRejected: true,
      replacementLinked: true,
      secondReplacementRejected: true,
      atomicReplaceReversedAndCreated: true,
      closedPeriodRejected: true,
      operationsAudited: true,
    }));
  } finally {
    await cleanup();
  }
}

function canonicalBasicOperationHash(
  request: {
    type: "INCOME" | "PURCHASE";
    concept: string;
    amount: string;
    civilDate: string;
    accountId: string;
  },
  accountType: "CASH" | "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "INVESTMENT",
): string {
  return hashCanonicalRequest({
    type: request.type,
    concept: request.concept.trim(),
    amountMinor: decimalToMinor(request.amount),
    civilDate: request.civilDate,
    accountId: request.accountId,
    accountType,
    splits: [],
  });
}

verify()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "La verificación de operaciones falló.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
