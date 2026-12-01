import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { idempotencyExpiresAt } from "@/lib/idempotency";

const MAX_SERIALIZABLE_ATTEMPTS = 3;

type IdempotencyKey = {
  userId: string;
  scope: string;
  key: string;
};

type ReservationInput = IdempotencyKey & {
  requestHash: string;
  now?: Date;
};

export type IdempotencyReservation =
  | { reused: false }
  | { reused: true; response: Prisma.JsonValue | null };

export async function reserveIdempotency(
  tx: Prisma.TransactionClient,
  input: ReservationInput,
): Promise<IdempotencyReservation> {
  const now = input.now ?? new Date();
  const where = {
    userId_scope_key: { userId: input.userId, scope: input.scope, key: input.key },
  };
  const previous = await tx.idempotencyRecord.findUnique({ where });

  if (previous && previous.expiresAt && previous.expiresAt <= now) {
    await tx.idempotencyRecord.delete({ where });
  } else if (previous) {
    if (previous.requestHash !== input.requestHash) {
      throw new Error("La clave de idempotencia ya fue usada con otros datos.");
    }

    if (previous.status === "COMPLETED") {
      return { reused: true, response: previous.response };
    }

    if (previous.status === "PROCESSING") {
      throw new Error("La solicitud idempotente todavía está en proceso.");
    }

    await tx.idempotencyRecord.delete({ where });
  }

  await tx.idempotencyRecord.create({
    data: {
      userId: input.userId,
      scope: input.scope,
      key: input.key,
      requestHash: input.requestHash,
      expiresAt: idempotencyExpiresAt(now),
    },
  });

  return { reused: false };
}

export async function completeIdempotency(
  tx: Prisma.TransactionClient,
  key: IdempotencyKey,
  response: Prisma.InputJsonObject,
): Promise<void> {
  await tx.idempotencyRecord.update({
    where: { userId_scope_key: key },
    data: { status: "COMPLETED", response },
  });
}

export async function recoverCompletedIdempotency(
  key: IdempotencyKey,
  requestHash: string,
): Promise<Prisma.JsonValue | null | undefined> {
  const previous = await db.idempotencyRecord.findUnique({
    where: { userId_scope_key: key },
  });

  if (!previous || (previous.expiresAt && previous.expiresAt <= new Date())) return undefined;
  if (previous.requestHash !== requestHash) {
    throw new Error("La clave de idempotencia ya fue usada con otros datos.");
  }
  if (previous.status !== "COMPLETED") {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }

  return previous.response;
}

export async function withSerializableRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_SERIALIZABLE_ATTEMPTS; attempt += 1) {
    try {
      return await db.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (!isSerializableConflict(error) || attempt === MAX_SERIALIZABLE_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 10));
    }
  }

  throw new Error("No fue posible completar la transacción serializable.");
}

export async function deleteExpiredIdempotencyRecords(referenceDate = new Date()): Promise<number> {
  const result = await db.idempotencyRecord.deleteMany({
    where: { expiresAt: { lte: referenceDate } },
  });
  return result.count;
}

function isSerializableConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
}
