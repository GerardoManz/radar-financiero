import "server-only";

import { createHash } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import { civilDateAtNoon, civilDateToDatabase } from "@/lib/dates";
import {
  buildBasicOperation,
  buildCardPayment,
  buildTransfer,
  type BasicOperationType,
} from "@/lib/financial-operation";
import { db } from "@/lib/db";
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

export type FinancialOperationDto = {
  id: string;
  type: string;
  concept: string;
  amount: string;
  civilDate: string;
  accountName: string;
};

export async function listRecentOperations(userId: string): Promise<FinancialOperationDto[]> {
  const operations = await db.financialOperation.findMany({
    where: { userId, status: { in: ["PENDING", "POSTED"] } },
    include: { movements: { include: { account: { select: { name: true } } } } },
    orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }],
    take: 30,
  });

  return operations.map((operation) => ({
    id: operation.id,
    type: operation.type,
    concept: operation.concept,
    amount: formatMxn(operation.amountMinor),
    civilDate: operation.civilDate.toISOString().slice(0, 10),
    accountName: operation.movements.map((movement) => movement.account.name).join(" → "),
  }));
}

export async function createBasicFinancialOperation(
  userId: string,
  requestId: string,
  request: BasicOperationRequest,
): Promise<string> {
  const requestHash = createHash("sha256").update(JSON.stringify(request)).digest("hex");

  try {
    return await db.$transaction(async (tx) => {
      const previous = await tx.idempotencyRecord.findUnique({
        where: { userId_scope_key: { userId, scope: "financial-operation:create", key: requestId } },
      });
      if (previous) return completedOperationId(previous.requestHash, requestHash, previous.response);

      const account = await tx.financialAccount.findFirst({
        where: { id: request.accountId, userId, status: "ACTIVE" },
        select: { id: true, type: true },
      });
      if (!account) throw new Error("La cuenta no existe o no pertenece al usuario.");

      const operation = buildBasicOperation({ ...request, accountType: account.type });
      await tx.idempotencyRecord.create({
        data: { userId, scope: "financial-operation:create", key: requestId, requestHash },
      });
      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: operation.type,
          concept: operation.concept,
          amountMinor: operation.amountMinor,
          occurredAt: civilDateAtNoon(operation.civilDate),
          postedAt: civilDateAtNoon(operation.civilDate),
          civilDate: civilDateToDatabase(operation.civilDate),
          movements: {
            create: {
              accountId: operation.accountId,
              kind: operation.movement.kind,
              amountMinor: operation.movement.amountMinor,
            },
          },
          purchaseDetail: operation.purchase
            ? { create: { financingMode: operation.purchase.financingMode } }
            : undefined,
        },
      });
      await tx.idempotencyRecord.update({
        where: { userId_scope_key: { userId, scope: "financial-operation:create", key: requestId } },
        data: { status: "COMPLETED", response: { operationId: created.id } },
      });
      return created.id;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const previous = await db.idempotencyRecord.findUnique({
      where: { userId_scope_key: { userId, scope: "financial-operation:create", key: requestId } },
    });
    if (!previous) throw error;
    return completedOperationId(previous.requestHash, requestHash, previous.response);
  }
}

export async function createTransferOperation(
  userId: string,
  requestId: string,
  request: TransferRequest,
): Promise<string> {
  const requestHash = createHash("sha256").update(JSON.stringify(request)).digest("hex");

  try {
    return await db.$transaction(async (tx) => {
      const previous = await tx.idempotencyRecord.findUnique({
        where: { userId_scope_key: { userId, scope: "financial-transfer:create", key: requestId } },
      });
      if (previous) return completedOperationId(previous.requestHash, requestHash, previous.response);

      const accounts = await tx.financialAccount.findMany({
        where: {
          id: { in: [request.sourceAccountId, request.destinationAccountId] },
          userId,
          status: "ACTIVE",
        },
        select: { id: true, type: true },
      });
      const source = accounts.find((account) => account.id === request.sourceAccountId);
      const destination = accounts.find((account) => account.id === request.destinationAccountId);
      if (!source || !destination) throw new Error("Una cuenta no existe o no pertenece al usuario.");

      const transfer = buildTransfer({
        ...request,
        sourceAccountType: source.type,
        destinationAccountType: destination.type,
      });
      await tx.idempotencyRecord.create({
        data: { userId, scope: "financial-transfer:create", key: requestId, requestHash },
      });
      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "TRANSFER",
          concept: transfer.concept,
          amountMinor: transfer.amountMinor,
          occurredAt: civilDateAtNoon(transfer.civilDate),
          postedAt: civilDateAtNoon(transfer.civilDate),
          civilDate: civilDateToDatabase(transfer.civilDate),
          movements: { create: transfer.movements },
        },
      });
      await tx.idempotencyRecord.update({
        where: { userId_scope_key: { userId, scope: "financial-transfer:create", key: requestId } },
        data: { status: "COMPLETED", response: { operationId: created.id } },
      });
      return created.id;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const previous = await db.idempotencyRecord.findUnique({
      where: { userId_scope_key: { userId, scope: "financial-transfer:create", key: requestId } },
    });
    if (!previous) throw error;
    return completedOperationId(previous.requestHash, requestHash, previous.response);
  }
}

export async function createCardPaymentOperation(
  userId: string,
  requestId: string,
  request: CardPaymentRequest,
): Promise<string> {
  const requestHash = createHash("sha256").update(JSON.stringify(request)).digest("hex");
  const scope = "card-payment:create";

  try {
    return await db.$transaction(async (tx) => {
      const previous = await tx.idempotencyRecord.findUnique({
        where: { userId_scope_key: { userId, scope, key: requestId } },
      });
      if (previous) return completedOperationId(previous.requestHash, requestHash, previous.response);

      const accounts = await tx.financialAccount.findMany({
        where: { id: { in: [request.sourceAccountId, request.creditAccountId] }, userId, status: "ACTIVE" },
        select: { id: true, type: true },
      });
      const source = accounts.find((account) => account.id === request.sourceAccountId);
      const credit = accounts.find((account) => account.id === request.creditAccountId);
      if (!source || !credit) throw new Error("Una cuenta no existe o no pertenece al usuario.");

      const payment = buildCardPayment({
        ...request,
        sourceAccountType: source.type,
        creditAccountType: credit.type,
      });
      await tx.idempotencyRecord.create({ data: { userId, scope, key: requestId, requestHash } });
      const paidAt = civilDateAtNoon(payment.civilDate);
      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "CARD_PAYMENT",
          concept: payment.concept,
          amountMinor: payment.amountMinor,
          occurredAt: paidAt,
          postedAt: paidAt,
          civilDate: civilDateToDatabase(payment.civilDate),
          movements: { create: payment.movements },
          payment: {
            create: {
              creditAccountId: payment.creditAccountId,
              amountMinor: payment.amountMinor,
              paidAt,
            },
          },
        },
      });
      await tx.idempotencyRecord.update({
        where: { userId_scope_key: { userId, scope, key: requestId } },
        data: { status: "COMPLETED", response: { operationId: created.id } },
      });
      return created.id;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const previous = await db.idempotencyRecord.findUnique({
      where: { userId_scope_key: { userId, scope, key: requestId } },
    });
    if (!previous) throw error;
    return completedOperationId(previous.requestHash, requestHash, previous.response);
  }
}

function completedOperationId(storedHash: string, requestHash: string, response: Prisma.JsonValue | null): string {
  if (storedHash !== requestHash) throw new Error("La clave de idempotencia ya fue usada con otros datos.");
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const operationId = (response as Prisma.JsonObject).operationId;
  if (typeof operationId !== "string") throw new Error("La respuesta idempotente es inválida.");
  return operationId;
}
