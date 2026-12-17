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
import { autoClassifyPurchase } from "@/lib/auto-classifier";
import {
  allocatePaymentToInstallments,
  assertOperationVoidable,
  buildBasicOperation,
  buildCardPayment,
  buildMsiPurchase,
  buildPurchaseSplits,
  buildRefundOperation,
  buildTransfer,
  FinancialOperationRuleError,
  planOperationReversal,
  type AccountMovementKind,
  type BasicOperationType,
  type OperationSnapshot,
  type OperationStatusKind,
  type PurchaseSplitDraft,
} from "@/lib/financial-operation";
import { db } from "@/lib/db";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { decimalToMinor, formatMxn, minorToDecimalString, sumMinor } from "@/lib/money";

export type BasicOperationRequest = {
  type: BasicOperationType;
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
  splits?: PurchaseSplitDraft[];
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
  applyToInstallments?: boolean;
};

export type RefundRequest = {
  originalOperationId: string;
  concept: string;
  amount: string;
  civilDate: string;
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
  accountIds: string[];
  categoryName: string | null;
  isAntExpense: boolean;
  refundedFormatted: string | null;
  remainingRefundableDecimal: string | null;
  splits: Array<{ id: string; description: string; amountFormatted: string }>;
  status: OperationStatusValue;
  stateLabel: string | null;
  stateNote: string | null;
  sourceOperationId: string | null;
  reversalId: string | null;
  replacementId: string | null;
};

type PreparedOperation = {
  type: "INCOME" | "PURCHASE" | "TRANSFER" | "CARD_PAYMENT" | "REVERSAL" | "REFUND";
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  occurredAt: Date;
  postedAt: Date | null;
  movements: Array<{ accountId: string; kind: AccountMovementKind; amountMinor: bigint }>;
  purchase: null | {
    financingMode: "CASH" | "DEBIT" | "CREDIT_SINGLE_PAYMENT";
    splits?: Array<{ description: string; amountMinor: bigint }>;
  };
  payment: null | {
    creditAccountId: string;
    amountMinor: bigint;
    paidAt: Date;
    applyToInstallments?: boolean;
  };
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

export async function countUserOperations(userId: string): Promise<number> {
  return db.financialOperation.count({ where: { userId } });
}

export async function listRecentOperations(
  userId: string,
  options?: { skip?: number; take?: number },
): Promise<FinancialOperationDto[]> {
  const skip = Math.max(0, Math.trunc(options?.skip ?? 0));
  const take = Math.min(100, Math.max(1, Math.trunc(options?.take ?? 100)));

  const operations = await db.financialOperation.findMany({
    where: { userId },
    include: {
      movements: { include: { account: { select: { id: true, name: true } } } },
      derivedOperations: { select: { id: true, type: true } },
      purchaseDetail: {
        include: {
          category: { select: { name: true } },
          splits: { orderBy: { createdAt: "asc" } },
        },
      },
      refundAsOriginal: {
        where: { refundOperation: { status: "POSTED" } },
        select: { amountMinor: true },
      },
    },
    orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
  });

  return operations.map((operation) => {
    const reversal = operation.derivedOperations.find((derived) => derived.type === "REVERSAL");
    const replacement = operation.derivedOperations.find(
      (derived) => derived.type !== "REVERSAL" && derived.type !== "REFUND",
    );
    const refundedMinor = sumMinor(operation.refundAsOriginal.map((r) => r.amountMinor));
    const remainingMinor = operation.amountMinor > refundedMinor ? operation.amountMinor - refundedMinor : 0n;

    return {
      id: operation.id,
      type: operation.type,
      concept: operation.concept,
      amount: formatMxn(operation.amountMinor),
      civilDate: operation.civilDate.toISOString().slice(0, 10),
      accountName: operation.movements.map((movement) => movement.account.name).join(" → "),
      accountIds: operation.movements.map((movement) => movement.account.id),
      categoryName: operation.purchaseDetail?.category?.name ?? null,
      isAntExpense: Boolean(operation.purchaseDetail?.isAntExpenseCandidate),
      refundedFormatted: refundedMinor > 0n ? formatMxn(refundedMinor) : null,
      remainingRefundableDecimal:
        operation.type === "PURCHASE" && operation.status === "POSTED" && remainingMinor > 0n
          ? minorToDecimalString(remainingMinor)
          : null,
      splits: (operation.purchaseDetail?.splits ?? []).map((split) => ({
        id: split.id,
        description: split.description,
        amountFormatted: formatMxn(split.amountMinor),
      })),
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
      const builtSplits = operation.purchase && request.splits && request.splits.length > 0
        ? buildPurchaseSplits(operation.amountMinor, request.splits)
        : undefined;
      requestHash = hashCanonicalRequest({
        type: operation.type,
        concept: operation.concept,
        amountMinor: operation.amountMinor,
        civilDate: operation.civilDate,
        accountId: operation.accountId,
        accountType: account.type,
        splits: builtSplits?.map((split) => ({
          description: split.description,
          amountMinor: split.amountMinor,
        })) ?? [],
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
        purchase: operation.purchase
          ? { financingMode: operation.purchase.financingMode, splits: builtSplits }
          : null,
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
        applyToInstallments: request.applyToInstallments ?? true,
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
        payment: {
          creditAccountId: payment.creditAccountId,
          amountMinor: payment.amountMinor,
          paidAt,
          applyToInstallments: request.applyToInstallments ?? true,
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
      const classification = await resolvePurchaseClassification(tx, userId, msi.concept, msi.principalMinor);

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
            create: {
              financingMode: "MSI",
              categoryId: classification.categoryId,
              merchantId: classification.merchantId,
              necessity: classification.necessity,
              recurrence: classification.recurrence,
              isAntExpenseCandidate: classification.isAntExpenseCandidate,
              antExpenseReason: classification.antExpenseReason,
              classificationPending: false,
            },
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
          concept: replacement.request.concept.trim(),
          amountMinor: safeCanonicalAmount(replacement.request.amount),
          civilDate: replacement.request.civilDate,
          accountId: replacement.request.accountId,
          splits: (replacement.request.splits ?? []).map((split) => ({
            description: split.description.trim(),
            amountMinor: safeCanonicalAmount(split.amount),
          })),
        }
      : replacement.kind === "transfer"
        ? {
            kind: replacement.kind,
            concept: replacement.request.concept.trim(),
            amountMinor: safeCanonicalAmount(replacement.request.amount),
            civilDate: replacement.request.civilDate,
            sourceAccountId: replacement.request.sourceAccountId,
            destinationAccountId: replacement.request.destinationAccountId,
          }
        : {
            kind: replacement.kind,
            concept: replacement.request.concept.trim(),
            amountMinor: safeCanonicalAmount(replacement.request.amount),
            civilDate: replacement.request.civilDate,
            sourceAccountId: replacement.request.sourceAccountId,
            creditAccountId: replacement.request.creditAccountId,
            applyToInstallments: replacement.request.applyToInstallments ?? true,
          },
  });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const original = await loadModifiableOperation(tx, userId, operationId);
      const existingReplacement = await tx.financialOperation.findFirst({
        where: { sourceOperationId: original.id, userId, type: { notIn: ["REVERSAL", "REFUND"] } },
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
    const builtSplits = operation.purchase && replacement.request.splits && replacement.request.splits.length > 0
      ? buildPurchaseSplits(operation.amountMinor, replacement.request.splits)
      : undefined;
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
      purchase: operation.purchase
        ? { financingMode: operation.purchase.financingMode, splits: builtSplits }
        : null,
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
    payment: {
      creditAccountId: payment.creditAccountId,
      amountMinor: payment.amountMinor,
      paidAt,
      applyToInstallments: replacement.request.applyToInstallments ?? true,
    },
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

  let reversedApplicationsCount = 0;
  let canceledInstallmentsCount = 0;

  // FIN-01: If reversing a CARD_PAYMENT, reverse Payment status, delete its applications,
  // and recompute paidMinor & status of every affected MSI installment from remaining POSTED payments.
  const payment = await tx.payment.findUnique({
    where: { operationId },
    include: { applications: { select: { installmentId: true } } },
  });
  if (payment) {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "VOIDED" },
    });

    const affectedInstallmentIds = [...new Set(payment.applications.map((app) => app.installmentId))];
    if (affectedInstallmentIds.length > 0) {
      const deleted = await tx.paymentApplication.deleteMany({
        where: { userId, paymentId: payment.id },
      });
      reversedApplicationsCount = deleted.count;

      const installments = await tx.installment.findMany({
        where: { userId, id: { in: affectedInstallmentIds } },
        include: {
          applications: {
            where: { payment: { status: "POSTED" } },
            select: { amountMinor: true },
          },
        },
      });

      for (const installment of installments) {
        const nextPaidMinor = sumMinor(installment.applications.map((app) => app.amountMinor));
        const nextStatus = installment.status === "CANCELED"
          ? "CANCELED"
          : nextPaidMinor >= installment.principalMinor
            ? "PAID"
            : nextPaidMinor > 0n
              ? "PARTIALLY_PAID"
              : "SCHEDULED";

        await tx.installment.update({
          where: { id: installment.id },
          data: { paidMinor: nextPaidMinor, status: nextStatus },
        });
      }
    }
  }

  // FIN-01: If reversing an MSI PURCHASE, cancel its installment schedule and clear open applications.
  const installmentPlan = await tx.installmentPlan.findUnique({
    where: { purchaseOperationId: operationId },
    include: { installments: { select: { id: true } } },
  });
  if (installmentPlan) {
    const planInstallmentIds = installmentPlan.installments.map((item) => item.id);
    if (planInstallmentIds.length > 0) {
      const deletedApps = await tx.paymentApplication.deleteMany({
        where: { userId, installmentId: { in: planInstallmentIds } },
      });
      reversedApplicationsCount += deletedApps.count;

      const canceled = await tx.installment.updateMany({
        where: { userId, planId: installmentPlan.id },
        data: { paidMinor: 0n, status: "CANCELED" },
      });
      canceledInstallmentsCount = canceled.count;
    }
  }

  await recordAudit(tx, {
    userId,
    operationId,
    entityType: "FinancialOperation",
    entityId: operationId,
    action: "UPDATE",
    before: { status: previousStatus },
    after: {
      status: "REVERSED",
      reversalOperationId: reversalId,
      ...(reversedApplicationsCount > 0 ? { reversedApplicationsCount } : {}),
      ...(canceledInstallmentsCount > 0 ? { canceledInstallmentsCount } : {}),
    },
  });
}

async function resolvePurchaseClassification(
  tx: Prisma.TransactionClient,
  userId: string,
  concept: string,
  amountMinor: bigint,
) {
  const settings = await tx.userSettings.findUnique({
    where: { userId },
    select: { antExpenseThresholdMinor: true },
  });
  const threshold = settings?.antExpenseThresholdMinor ?? 15000n;
  const classified = autoClassifyPurchase(concept, amountMinor, threshold);

  const category = await tx.category.upsert({
    where: { userId_slug: { userId, slug: classified.categorySlug } },
    create: { userId, name: classified.categoryName, slug: classified.categorySlug, isSystem: true },
    update: {},
    select: { id: true },
  });
  const merchant = await tx.merchant.upsert({
    where: { userId_normalizedName: { userId, normalizedName: classified.merchantNormalized } },
    create: { userId, name: classified.merchantName, normalizedName: classified.merchantNormalized },
    update: {},
    select: { id: true },
  });

  return {
    categoryId: category.id,
    merchantId: merchant.id,
    necessity: classified.necessity,
    recurrence: classified.recurrence,
    isAntExpenseCandidate: classified.isAntExpenseCandidate,
    antExpenseReason: classified.antExpenseReason,
  };
}

export async function createRefundOperation(
  userId: string,
  requestId: string,
  request: RefundRequest,
): Promise<string> {
  const scope = "financial-refund:create";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({
    originalOperationId: request.originalOperationId,
    concept: request.concept.trim(),
    amountMinor: safeCanonicalAmount(request.amount),
    civilDate: request.civilDate,
  });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const original = await loadModifiableOperation(tx, userId, request.originalOperationId);
      if (original.movements.length === 0) {
        throw new FinancialOperationRuleError("La compra original no tiene cuenta asociada.");
      }
      const existingRefunds = await tx.refund.findMany({
        where: {
          userId,
          originalOperationId: original.id,
          refundOperation: { status: "POSTED" },
        },
        select: { amountMinor: true },
      });
      const alreadyRefundedMinor = sumMinor(existingRefunds.map((item) => item.amountMinor));

      const refundPlan = buildRefundOperation({
        originalOperationId: original.id,
        originalType: original.type,
        originalStatus: original.status,
        originalAmountMinor: original.amountMinor,
        alreadyRefundedMinor,
        originalAccountId: original.movements[0].accountId,
        concept: request.concept,
        amount: request.amount,
        civilDate: request.civilDate,
      });

      const occurredAt = civilDateAtNoon(refundPlan.civilDate);
      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "REFUND",
          concept: refundPlan.concept,
          amountMinor: refundPlan.amountMinor,
          occurredAt,
          postedAt: occurredAt,
          civilDate: civilDateToDatabase(refundPlan.civilDate),
          sourceOperationId: original.id,
          movements: {
            create: [{
              accountId: refundPlan.movement.accountId,
              kind: "REFUND",
              amountMinor: refundPlan.movement.amountMinor,
            }],
          },
          refundAsRefund: {
            create: {
              originalOperationId: original.id,
              amountMinor: refundPlan.amountMinor,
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
          operationType: "REFUND",
          originalOperationId: original.id,
        },
      });

      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function savePurchaseSplits(
  userId: string,
  requestId: string,
  operationId: string,
  drafts: readonly PurchaseSplitDraft[],
): Promise<string> {
  const scope = "financial-operation:splits";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({
    operationId,
    drafts: drafts.map((draft) => ({
      description: draft.description.trim(),
      amountMinor: safeCanonicalAmount(draft.amount),
    })),
  });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const original = await loadModifiableOperation(tx, userId, operationId);
      if (original.type !== "PURCHASE" || original.status !== "POSTED") {
        throw new FinancialOperationRuleError("Solo una compra publicada puede desglosarse.");
      }

      const built = buildPurchaseSplits(original.amountMinor, drafts);
      await tx.purchaseSplit.deleteMany({ where: { userId, operationId: original.id } });
      await tx.purchaseSplit.createMany({
        data: built.map((item) => ({
          userId,
          operationId: original.id,
          description: item.description,
          amountMinor: item.amountMinor,
        })),
      });

      await recordAudit(tx, {
        userId,
        operationId: original.id,
        entityType: "FinancialOperation",
        entityId: original.id,
        action: "UPDATE",
        after: { splitsCount: built.length },
      });

      await completeIdempotency(tx, idempotencyKey, { operationId: original.id });
      return original.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

async function insertPreparedOperation(
  tx: Prisma.TransactionClient,
  userId: string,
  prepared: PreparedOperation,
): Promise<{ id: string }> {
  const classification = prepared.purchase
    ? await resolvePurchaseClassification(tx, userId, prepared.concept, prepared.amountMinor)
    : null;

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
      purchaseDetail: prepared.purchase && classification
        ? {
            create: {
              financingMode: prepared.purchase.financingMode,
              categoryId: classification.categoryId,
              merchantId: classification.merchantId,
              necessity: classification.necessity,
              recurrence: classification.recurrence,
              isAntExpenseCandidate: classification.isAntExpenseCandidate,
              antExpenseReason: classification.antExpenseReason,
              classificationPending: false,
              splits: prepared.purchase.splits && prepared.purchase.splits.length > 0
                ? {
                    create: prepared.purchase.splits.map((split) => ({
                      description: split.description,
                      amountMinor: split.amountMinor,
                    })),
                  }
                : undefined,
            },
          }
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
    include: { payment: { select: { id: true } } },
  });

  // FIFO auto-application of card payments to open MSI installments for that credit card
  if (prepared.payment && prepared.payment.applyToInstallments !== false && created.payment) {
    const openInstallments = await tx.installment.findMany({
      where: {
        userId,
        plan: {
          creditAccountId: prepared.payment.creditAccountId,
          purchaseOperation: { status: "POSTED" },
        },
        status: { in: ["SCHEDULED", "PARTIALLY_PAID", "OVERDUE"] },
      },
      orderBy: [{ dueDate: "asc" }, { installmentNo: "asc" }],
      select: { id: true, principalMinor: true, paidMinor: true },
    });

    const allocations = allocatePaymentToInstallments(prepared.payment.amountMinor, openInstallments);
    for (const allocation of allocations) {
      await tx.paymentApplication.create({
        data: {
          userId,
          paymentId: created.payment.id,
          installmentId: allocation.installmentId,
          amountMinor: allocation.appliedMinor,
        },
      });
      await tx.installment.update({
        where: { id: allocation.installmentId },
        data: {
          paidMinor: allocation.nextPaidMinor,
          status: allocation.nextStatus,
        },
      });
    }
  }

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
  if (operation.type === "REFUND") return "Devolución";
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
  if (operation.type === "REFUND") return "Devolución vinculada a una compra anterior.";
  if (operation.sourceOperationId) return "Reemplazo de una operación revertida.";
  return null;
}

function safeCanonicalAmount(raw: string): bigint | string {
  try {
    return decimalToMinor(raw.trim());
  } catch {
    return raw.trim();
  }
}

function completedOperationId(response: Prisma.JsonValue | null): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const operationId = (response as Prisma.JsonObject).operationId;
  if (typeof operationId !== "string") throw new Error("La respuesta idempotente es inválida.");
  return operationId;
}
