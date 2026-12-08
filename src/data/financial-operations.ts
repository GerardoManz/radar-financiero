import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { recordAudit } from "@/data/audit-events";
import { requireActiveAccounts } from "@/data/account-access";
import {
  completeIdempotency,
  recoverCompletedIdempotency,
  reserveIdempotency,
  withSerializableRetry,
} from "@/data/idempotency";
import { civilDateAtNoon, civilDateToDatabase } from "@/lib/dates";
import {
  assertOperationVoidable,
  buildBasicOperation,
  buildCardPayment,
  buildMsiPurchase,
  buildTransfer,
  FinancialOperationRuleError,
  planOperationReversal,
  type AccountMovementKind,
  type BasicOperationType,
  type OperationSnapshot,
  type OperationStatusKind,
} from "@/lib/financial-operation";
import { db } from "@/lib/db";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn } from "@/lib/money";

export type BasicOperationRequest = {
  type: BasicOperationType;
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
};

export type TransferRequest = {
  concept: string;
  amount: string;
  civilDate: string;
  sourceAccountId: string;
  destinationAccountId: string;
};

export type CardPaymentRequest = {
  concept: string;
  amount: string;
  civilDate: string;
  sourceAccountId: string;
  creditAccountId: string;
};

export type MsiPurchaseRequest = {
  concept: string;
  amount: string;
  civilDate: string;
  creditAccountId: string;
  installmentCount: number;
};

export type InstallmentPlanDto = {
  id: string;
  concept: string;
  creditAccountName: string;
  principalFormatted: string;
  paidFormatted: string;
  remainingFormatted: string;
  installmentCount: number;
  paidInstallments: number;
  nextDueDate: string | null;
  progressPercent: number;
  installments: Array<{
    id: string;
    installmentNo: number;
    dueDate: string;
    principalFormatted: string;
    status: string;
  }>;
};

export type ReplaceOperationRequest =
  | { kind: "basic"; request: BasicOperationRequest }
  | { kind: "transfer"; request: TransferRequest }
  | { kind: "cardPayment"; request: CardPaymentRequest };

export type OperationStatusValue = "PENDING" | "POSTED" | "VOIDED" | "REVERSED";

export type FinancialOperationDto = {
  id: string;
  type: string;
  concept: string;
  amount: string;
  civilDate: string;
  accountName: string;
  status: OperationStatusValue;
  stateLabel: string | null;
  stateNote: string | null;
  sourceOperationId: string | null;
  reversalId: string | null;
  replacementId: string | null;
};

type PreparedOperation = {
  type: "INCOME" | "PURCHASE" | "TRANSFER" | "CARD_PAYMENT" | "REVERSAL";
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  occurredAt: Date;
  postedAt: Date | null;
  movements: Array<{ accountId: string; kind: AccountMovementKind; amountMinor: bigint }>;
  purchase: null | { financingMode: "CASH" | "DEBIT" | "CREDIT_SINGLE_PAYMENT" };
  payment: null | { creditAccountId: string; amountMinor: bigint; paidAt: Date };
  sourceOperationId?: string;
};

type LoadedOperation = Prisma.FinancialOperationGetPayload<{
  include: {
    movements: { include: { account: { select: { type: true } } } };
    closeSnapshots: { select: { closeId: true } };
  };
}>;

const STATE_LABELS: Record<OperationStatusValue, string> = {
  PENDING: "Pendiente",
  POSTED: "Publicada",
  VOIDED: "Anulada",
  REVERSED: "Revertida",
};

export async function listRecentOperations(userId: string): Promise<FinancialOperationDto[]> {
  const operations = await db.financialOperation.findMany({
    where: { userId },
    include: {
      movements: { include: { account: { select: { name: true } } } },
      derivedOperations: { select: { id: true, type: true } },
    },
    orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }],
    take: 30,
  });

  return operations.map((operation) => {
    const reversal = operation.derivedOperations.find((derived) => derived.type === "REVERSAL");
    const replacement = operation.derivedOperations.find((derived) => derived.type !== "REVERSAL");
    return {
      id: operation.id,
      type: operation.type,
      concept: operation.concept,
      amount: formatMxn(operation.amountMinor),
      civilDate: operation.civilDate.toISOString().slice(0, 10),
      accountName: operation.movements.map((movement) => movement.account.name).join(" → "),
      status: operation.status,
      stateLabel: operationStateLabel(operation),
      stateNote: operationStateNote(operation, Boolean(replacement)),
      sourceOperationId: operation.sourceOperationId,
      reversalId: reversal?.id ?? null,
      replacementId: replacement?.id ?? null,
    };
  });
}

export async function createBasicFinancialOperation(
  userId: string,
  requestId: string,
  request: BasicOperationRequest,
): Promise<string> {
  const scope = "financial-operation:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const [account] = await requireActiveAccounts(tx, userId, [request.accountId]);
      const operation = buildBasicOperation({ ...request, accountType: account.type });
      requestHash = hashCanonicalRequest({
        type: operation.type,
        concept: operation.concept,
        amountMinor: operation.amountMinor,
        civilDate: operation.civilDate,
        accountId: operation.accountId,
        accountType: account.type,
      });
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const created = await insertPreparedOperation(tx, userId, {
        type: operation.type,
        concept: operation.concept,
        amountMinor: operation.amountMinor,
        civilDate: operation.civilDate,
        occurredAt: civilDateAtNoon(operation.civilDate),
        postedAt: civilDateAtNoon(operation.civilDate),
        movements: [{
          accountId: operation.accountId,
          kind: operation.movement.kind,
          amountMinor: operation.movement.amountMinor,
        }],
        purchase: operation.purchase,
        payment: null,
      });
      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function createTransferOperation(
  userId: string,
  requestId: string,
  request: TransferRequest,
): Promise<string> {
  const scope = "financial-transfer:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const accounts = await requireActiveAccounts(tx, userId, [
        request.sourceAccountId,
        request.destinationAccountId,
      ]);
      const source = accounts.find((account) => account.id === request.sourceAccountId);
      const destination = accounts.find((account) => account.id === request.destinationAccountId);
      if (!source || !destination) throw new FinancialOperationRuleError("Las cuentas de la transferencia no están disponibles.");

      const transfer = buildTransfer({
        ...request,
        sourceAccountType: source.type,
        destinationAccountType: destination.type,
      });
      requestHash = hashCanonicalRequest({
        concept: transfer.concept,
        amountMinor: transfer.amountMinor,
        civilDate: transfer.civilDate,
        sourceAccountId: request.sourceAccountId,
        sourceAccountType: source.type,
        destinationAccountId: request.destinationAccountId,
        destinationAccountType: destination.type,
      });
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const created = await insertPreparedOperation(tx, userId, {
        type: "TRANSFER",
        concept: transfer.concept,
        amountMinor: transfer.amountMinor,
        civilDate: transfer.civilDate,
        occurredAt: civilDateAtNoon(transfer.civilDate),
        postedAt: civilDateAtNoon(transfer.civilDate),
        movements: transfer.movements.map((movement) => ({
          accountId: movement.accountId,
          kind: movement.kind,
          amountMinor: movement.amountMinor,
        })),
        purchase: null,
        payment: null,
      });
      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function createCardPaymentOperation(
  userId: string,
  requestId: string,
  request: CardPaymentRequest,
): Promise<string> {
  const scope = "card-payment:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const accounts = await requireActiveAccounts(tx, userId, [
        request.sourceAccountId,
        request.creditAccountId,
      ]);
      const source = accounts.find((account) => account.id === request.sourceAccountId);
      const credit = accounts.find((account) => account.id === request.creditAccountId);
      if (!source || !credit) throw new FinancialOperationRuleError("Las cuentas del pago no están disponibles.");

      const payment = buildCardPayment({
        ...request,
        sourceAccountType: source.type,
        creditAccountType: credit.type,
      });
      requestHash = hashCanonicalRequest({
        concept: payment.concept,
        amountMinor: payment.amountMinor,
        civilDate: payment.civilDate,
        sourceAccountId: request.sourceAccountId,
        sourceAccountType: source.type,
        creditAccountId: payment.creditAccountId,
        creditAccountType: credit.type,
      });
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const paidAt = civilDateAtNoon(payment.civilDate);
      const created = await insertPreparedOperation(tx, userId, {
        type: "CARD_PAYMENT",
        concept: payment.concept,
        amountMinor: payment.amountMinor,
        civilDate: payment.civilDate,
        occurredAt: paidAt,
        postedAt: paidAt,
        movements: payment.movements.map((movement) => ({
          accountId: movement.accountId,
          kind: movement.kind,
          amountMinor: movement.amountMinor,
        })),
        purchase: null,
        payment: { creditAccountId: payment.creditAccountId, amountMinor: payment.amountMinor, paidAt },
      });
      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function createMsiPurchaseOperation(
  userId: string,
  requestId: string,
  request: MsiPurchaseRequest,
): Promise<string> {
  const scope = "financial-msi:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const [creditAccount] = await requireActiveAccounts(tx, userId, [request.creditAccountId]);
      const cardConfig = await tx.creditCardConfig.findUnique({
        where: { accountId_userId: { accountId: creditAccount.id, userId } },
        select: { paymentDueDay: true },
      });

      const msi = buildMsiPurchase({
        ...request,
        creditAccountType: creditAccount.type,
        paymentDueDay: cardConfig?.paymentDueDay,
      });

      requestHash = hashCanonicalRequest({
        concept: msi.concept,
        principalMinor: msi.principalMinor,
        civilDate: msi.civilDate,
        creditAccountId: msi.creditAccountId,
        installmentCount: msi.installmentCount,
      });

      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const occurredAt = civilDateAtNoon(msi.civilDate);
      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "PURCHASE",
          concept: msi.concept,
          amountMinor: msi.principalMinor,
          occurredAt,
          postedAt: occurredAt,
          civilDate: civilDateToDatabase(msi.civilDate),
          movements: {
            create: [{
              accountId: msi.movement.accountId,
              kind: msi.movement.kind,
              amountMinor: msi.movement.amountMinor,
            }],
          },
          purchaseDetail: {
            create: { financingMode: "MSI" },
          },
          installmentPlan: {
            create: {
              creditAccountId: msi.creditAccountId,
              principalMinor: msi.principalMinor,
              installmentCount: msi.installmentCount,
              firstInstallmentDate: civilDateToDatabase(msi.firstInstallmentDate),
              installments: {
                create: msi.installments.map((item) => ({
                  installmentNo: item.installmentNo,
                  dueDate: civilDateToDatabase(item.dueDate),
                  principalMinor: item.principalMinor,
                })),
              },
            },
          },
        },
      });

      await recordAudit(tx, {
        userId,
        operationId: created.id,
        entityType: "FinancialOperation",
        entityId: created.id,
        action: "CREATE",
        after: {
          operationType: "PURCHASE",
          financingMode: "MSI",
          installmentCount: msi.installmentCount,
        },
      });

      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function listUserInstallmentPlans(userId: string): Promise<InstallmentPlanDto[]> {
  const plans = await db.installmentPlan.findMany({
    where: { userId },
    include: {
      purchaseOperation: { select: { concept: true, status: true } },
      creditAccount: { select: { name: true } },
      installments: { orderBy: { installmentNo: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return plans
    .filter((plan) => plan.purchaseOperation.status === "POSTED")
    .map((plan) => {
      const paidMinor = plan.installments.reduce((sum, item) => sum + item.paidMinor, 0n);
      const remainingMinor = plan.principalMinor > paidMinor ? plan.principalMinor - paidMinor : 0n;
      const paidInstallments = plan.installments.filter((item) => item.status === "PAID").length;
      const nextOpen = plan.installments.find((item) => item.status !== "PAID" && item.status !== "CANCELED");
      const progressPercent = plan.installmentCount > 0
        ? Math.round((paidInstallments / plan.installmentCount) * 100)
        : 0;

      return {
        id: plan.id,
        concept: plan.purchaseOperation.concept,
        creditAccountName: plan.creditAccount.name,
        principalFormatted: formatMxn(plan.principalMinor),
        paidFormatted: formatMxn(paidMinor),
        remainingFormatted: formatMxn(remainingMinor),
        installmentCount: plan.installmentCount,
        paidInstallments,
        nextDueDate: nextOpen ? nextOpen.dueDate.toISOString().slice(0, 10) : null,
        progressPercent,
        installments: plan.installments.map((item) => ({
          id: item.id,
          installmentNo: item.installmentNo,
          dueDate: item.dueDate.toISOString().slice(0, 10),
          principalFormatted: formatMxn(item.principalMinor),
          status: item.status,
        })),
      };
    });
}

export async function reverseFinancialOperation(
  userId: string,
  requestId: string,
  operationId: string,
): Promise<string> {
  const scope = "financial-operation:reverse";
  const requestHash = hashCanonicalRequest({ operationId, action: "reverse" });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const original = await loadModifiableOperation(tx, userId, operationId);
      const plan = planOperationReversal(toOperationSnapshot(original));

      const reversal = await insertPreparedOperation(tx, userId, {
        type: "REVERSAL",
        concept: plan.concept,
        amountMinor: plan.amountMinor,
        civilDate: plan.civilDate,
        occurredAt: new Date(),
        postedAt: new Date(),
        movements: plan.movements.map(({ accountId, kind, amountMinor }) => ({ accountId, kind, amountMinor })),
        purchase: null,
        payment: null,
        sourceOperationId: original.id,
      });
      await markOperationReversed(tx, userId, original.id, original.status, reversal.id);

      await completeIdempotency(tx, idempotencyKey, {
        operationId: reversal.id,
        reversedOperationId: original.id,
      });
      return reversal.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function voidFinancialOperation(
  userId: string,
  requestId: string,
  operationId: string,
): Promise<string> {
  const scope = "financial-operation:void";
  const requestHash = hashCanonicalRequest({ operationId, action: "void" });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const original = await loadModifiableOperation(tx, userId, operationId);
      assertOperationVoidable(toOperationSnapshot(original));

      const voided = await tx.financialOperation.updateMany({
        where: { id: original.id, status: original.status },
        data: { status: "VOIDED" },
      });
      if (voided.count !== 1) {
        throw new FinancialOperationRuleError("La operación cambió de estado; vuelve a intentar la anulación.");
      }
      await recordAudit(tx, {
        userId,
        operationId: original.id,
        entityType: "FinancialOperation",
        entityId: original.id,
        action: "UPDATE",
        before: { status: original.status },
        after: { status: "VOIDED" },
      });

      await completeIdempotency(tx, idempotencyKey, { operationId: original.id, status: "VOIDED" });
      return original.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function replaceFinancialOperation(
  userId: string,
  requestId: string,
  operationId: string,
  replacement: ReplaceOperationRequest,
): Promise<string> {
  const scope = "financial-operation:replace";
  const requestHash = hashCanonicalRequest({
    operationId,
    replacement: replacement.kind === "basic"
      ? {
          kind: replacement.kind,
          type: replacement.request.type,
          concept: replacement.request.concept,
          amount: replacement.request.amount,
          civilDate: replacement.request.civilDate,
          accountId: replacement.request.accountId,
        }
      : replacement.kind === "transfer"
        ? {
            kind: replacement.kind,
            concept: replacement.request.concept,
            amount: replacement.request.amount,
            civilDate: replacement.request.civilDate,
            sourceAccountId: replacement.request.sourceAccountId,
            destinationAccountId: replacement.request.destinationAccountId,
          }
        : {
            kind: replacement.kind,
            concept: replacement.request.concept,
            amount: replacement.request.amount,
            civilDate: replacement.request.civilDate,
            sourceAccountId: replacement.request.sourceAccountId,
            creditAccountId: replacement.request.creditAccountId,
          },
  });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const original = await loadModifiableOperation(tx, userId, operationId);
      const existingReplacement = await tx.financialOperation.findFirst({
        where: { sourceOperationId: original.id, userId, type: { not: "REVERSAL" } },
        select: { id: true },
      });
      if (existingReplacement) {
        throw new FinancialOperationRuleError("Ya existe un reemplazo para esta operación.");
      }
      if (original.status !== "POSTED" && original.status !== "REVERSED") {
        throw new FinancialOperationRuleError("Solo una operación publicada o revertida puede reemplazarse.");
      }

      const prepared = await prepareReplacement(tx, userId, replacement);
      let reversedOperationId: string | null = null;

      if (original.status === "POSTED") {
        const plan = planOperationReversal(toOperationSnapshot(original));
        const reversal = await insertPreparedOperation(tx, userId, {
          type: "REVERSAL",
          concept: plan.concept,
          amountMinor: plan.amountMinor,
          civilDate: plan.civilDate,
          occurredAt: new Date(),
          postedAt: new Date(),
          movements: plan.movements.map(({ accountId, kind, amountMinor }) => ({ accountId, kind, amountMinor })),
          purchase: null,
          payment: null,
          sourceOperationId: original.id,
        });
        await markOperationReversed(tx, userId, original.id, original.status, reversal.id);
        reversedOperationId = reversal.id;
      }

      const created = await insertPreparedOperation(tx, userId, {
        ...prepared,
        sourceOperationId: original.id,
      });

      await completeIdempotency(tx, idempotencyKey, {
        operationId: created.id,
        reversedOperationId,
      });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

async function prepareReplacement(
  tx: Prisma.TransactionClient,
  userId: string,
  replacement: ReplaceOperationRequest,
): Promise<PreparedOperation> {
  if (replacement.kind === "basic") {
    const [account] = await requireActiveAccounts(tx, userId, [replacement.request.accountId]);
    const operation = buildBasicOperation({ ...replacement.request, accountType: account.type });
    return {
      type: operation.type,
      concept: operation.concept,
      amountMinor: operation.amountMinor,
      civilDate: operation.civilDate,
      occurredAt: civilDateAtNoon(operation.civilDate),
      postedAt: civilDateAtNoon(operation.civilDate),
      movements: [{
        accountId: operation.accountId,
        kind: operation.movement.kind,
        amountMinor: operation.movement.amountMinor,
      }],
      purchase: operation.purchase,
      payment: null,
    };
  }

  if (replacement.kind === "transfer") {
    const accounts = await requireActiveAccounts(tx, userId, [
      replacement.request.sourceAccountId,
      replacement.request.destinationAccountId,
    ]);
    const source = accounts.find((account) => account.id === replacement.request.sourceAccountId);
    const destination = accounts.find((account) => account.id === replacement.request.destinationAccountId);
    if (!source || !destination) {
      throw new FinancialOperationRuleError("Las cuentas de la transferencia no están disponibles.");
    }
    const transfer = buildTransfer({
      ...replacement.request,
      sourceAccountType: source.type,
      destinationAccountType: destination.type,
    });
    return {
      type: "TRANSFER",
      concept: transfer.concept,
      amountMinor: transfer.amountMinor,
      civilDate: transfer.civilDate,
      occurredAt: civilDateAtNoon(transfer.civilDate),
      postedAt: civilDateAtNoon(transfer.civilDate),
      movements: transfer.movements.map((movement) => ({
        accountId: movement.accountId,
        kind: movement.kind,
        amountMinor: movement.amountMinor,
      })),
      purchase: null,
      payment: null,
    };
  }

  const accounts = await requireActiveAccounts(tx, userId, [
    replacement.request.sourceAccountId,
    replacement.request.creditAccountId,
  ]);
  const source = accounts.find((account) => account.id === replacement.request.sourceAccountId);
  const credit = accounts.find((account) => account.id === replacement.request.creditAccountId);
  if (!source || !credit) {
    throw new FinancialOperationRuleError("Las cuentas del pago no están disponibles.");
  }
  const payment = buildCardPayment({
    ...replacement.request,
    sourceAccountType: source.type,
    creditAccountType: credit.type,
  });
  const paidAt = civilDateAtNoon(payment.civilDate);
  return {
    type: "CARD_PAYMENT",
    concept: payment.concept,
    amountMinor: payment.amountMinor,
    civilDate: payment.civilDate,
    occurredAt: paidAt,
    postedAt: paidAt,
    movements: payment.movements.map((movement) => ({
      accountId: movement.accountId,
      kind: movement.kind,
      amountMinor: movement.amountMinor,
    })),
    purchase: null,
    payment: { creditAccountId: payment.creditAccountId, amountMinor: payment.amountMinor, paidAt },
  };
}

async function loadModifiableOperation(
  tx: Prisma.TransactionClient,
  userId: string,
  operationId: string,
): Promise<LoadedOperation> {
  const operation = await tx.financialOperation.findFirst({
    where: { id: operationId, userId },
    include: {
      movements: { include: { account: { select: { type: true } } } },
      closeSnapshots: { select: { closeId: true } },
    },
  });

  if (!operation) {
    throw new FinancialOperationRuleError("La operación no existe o no pertenece al usuario.");
  }
  if (operation.closeSnapshots.length > 0) {
    throw new FinancialOperationRuleError("La operación pertenece a un periodo cerrado y no puede modificarse.");
  }

  return operation;
}

async function markOperationReversed(
  tx: Prisma.TransactionClient,
  userId: string,
  operationId: string,
  previousStatus: OperationStatusKind,
  reversalId: string,
): Promise<void> {
  const updated = await tx.financialOperation.updateMany({
    where: { id: operationId, status: previousStatus },
    data: { status: "REVERSED" },
  });
  if (updated.count !== 1) {
    throw new FinancialOperationRuleError("La operación cambió de estado; vuelve a intentar el reverso.");
  }
  await recordAudit(tx, {
    userId,
    operationId,
    entityType: "FinancialOperation",
    entityId: operationId,
    action: "UPDATE",
    before: { status: previousStatus },
    after: { status: "REVERSED", reversalOperationId: reversalId },
  });
}

async function insertPreparedOperation(
  tx: Prisma.TransactionClient,
  userId: string,
  prepared: PreparedOperation,
): Promise<{ id: string }> {
  const created = await tx.financialOperation.create({
    data: {
      userId,
      createdByUserId: userId,
      type: prepared.type,
      concept: prepared.concept,
      amountMinor: prepared.amountMinor,
      occurredAt: prepared.occurredAt,
      postedAt: prepared.postedAt,
      civilDate: civilDateToDatabase(prepared.civilDate),
      sourceOperationId: prepared.sourceOperationId,
      movements: { create: prepared.movements },
      purchaseDetail: prepared.purchase
        ? { create: { financingMode: prepared.purchase.financingMode } }
        : undefined,
      payment: prepared.payment
        ? {
            create: {
              creditAccountId: prepared.payment.creditAccountId,
              amountMinor: prepared.payment.amountMinor,
              paidAt: prepared.payment.paidAt,
            },
          }
        : undefined,
    },
  });

  await recordAudit(tx, {
    userId,
    operationId: created.id,
    entityType: "FinancialOperation",
    entityId: created.id,
    action: "CREATE",
    after: {
      operationType: created.type,
      status: created.status,
      movementKinds: prepared.movements.map((movement) => movement.kind),
      hasPurchaseDetail: prepared.purchase !== null,
      hasPaymentDetail: prepared.payment !== null,
      ...(prepared.sourceOperationId ? { sourceOperationId: prepared.sourceOperationId } : {}),
    },
  });

  return { id: created.id };
}

function toOperationSnapshot(operation: LoadedOperation): OperationSnapshot {
  return {
    id: operation.id,
    type: operation.type,
    status: operation.status,
    concept: operation.concept,
    amountMinor: operation.amountMinor,
    civilDate: operation.civilDate.toISOString().slice(0, 10),
    movements: operation.movements.map((movement) => ({
      accountId: movement.accountId,
      accountType: movement.account.type,
      kind: movement.kind,
      amountMinor: movement.amountMinor,
    })),
  };
}

function operationStateLabel(operation: {
  status: OperationStatusValue;
  type: string;
  sourceOperationId: string | null;
}): string | null {
  if (operation.status === "VOIDED" || operation.status === "REVERSED" || operation.status === "PENDING") {
    return STATE_LABELS[operation.status];
  }
  if (operation.type === "REVERSAL") return "Reverso";
  if (operation.sourceOperationId) return "Reemplazo";
  return null;
}

function operationStateNote(
  operation: {
    status: OperationStatusValue;
    type: string;
    sourceOperationId: string | null;
  },
  hasReplacement: boolean,
): string | null {
  if (operation.status === "VOIDED") return "Anulada: no entra en saldos ni en consumo.";
  if (operation.status === "REVERSED") {
    return hasReplacement
      ? "Revertida y sustituida por el reemplazo que aparece debajo."
      : "Revertida: un reverso posterior contrarrestó sus movimientos.";
  }
  if (operation.status === "PENDING") return "Pendiente: todavía no entra en saldos.";
  if (operation.type === "REVERSAL") return "Reverso de una operación anterior.";
  if (operation.sourceOperationId) return "Reemplazo de una operación revertida.";
  return null;
}

function completedOperationId(response: Prisma.JsonValue | null): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const operationId = (response as Prisma.JsonObject).operationId;
  if (typeof operationId !== "string") throw new Error("La respuesta idempotente es inválida.");
  return operationId;
}
