import "dotenv/config";

import { Prisma } from "../src/generated/prisma/client";
import {
  archiveFinancialAccount,
  createFinancialAccount,
  listFinancialAccounts,
  updateFinancialAccount,
} from "../src/data/financial-accounts";
import { createBasicFinancialOperation } from "../src/data/financial-operations";
import { db } from "../src/lib/db";
import {
  buildFinancialAccount,
  FinancialAccountAccessError,
  FinancialAccountRuleError,
} from "../src/lib/financial-account";

const userId = "verification-account-owner";
const foreignUserId = "verification-account-outsider";
const requestId = "00000000-0000-4000-8000-000000000001";
const occurredAt = new Date("2026-11-18T18:00:00.000Z");
const civilDate = new Date("2026-11-18T00:00:00.000Z");

function uuid(sequence: number): string {
  return `00000000-0000-4000-8000-${sequence.toString(16).padStart(12, "0")}`;
}

async function cleanup() {
  await db.$transaction(async (tx) => {
    await tx.auditEvent.deleteMany({ where: { userId: { in: [userId, foreignUserId] } } });
    await tx.idempotencyRecord.deleteMany({ where: { userId: { in: [userId, foreignUserId] } } });
    await tx.purchaseDetail.deleteMany({ where: { userId } });
    await tx.accountMovement.deleteMany({ where: { userId } });
    await tx.financialOperation.deleteMany({ where: { userId } });
    await tx.creditCardConfig.deleteMany({ where: { userId } });
    await tx.financialAccount.deleteMany({ where: { userId } });
    await tx.merchant.deleteMany({ where: { userId: { in: [userId, foreignUserId] } } });
    await tx.category.deleteMany({ where: { userId: { in: [userId, foreignUserId] } } });
    await tx.user.deleteMany({ where: { id: { in: [userId, foreignUserId] } } });
  });
}

async function expectAccessError(
  operation: () => Promise<unknown>,
  reason: FinancialAccountAccessError["reason"],
  label: string,
): Promise<void> {
  try {
    await operation();
  } catch (error) {
    if (
      error instanceof FinancialAccountAccessError &&
      error.reason === reason
    ) return;
    throw new Error(`${label} devolvió un error inesperado.`);
  }
  throw new Error(`${label} no fue rechazada.`);
}

async function verify() {
  await cleanup();
  await db.user.createMany({
    data: [
      { id: userId, name: "Account Verification", email: "account-verification@radar-financiero.local" },
      { id: foreignUserId, name: "Account Outsider", email: "account-outsider@radar-financiero.local" },
    ],
  });

  try {
    const account = buildFinancialAccount({
      name: "Tarjeta verificada",
      type: "CREDIT_CARD",
      institution: "Banco sintético",
      lastFour: "1234",
      openingBalance: "-1000.01",
      statementDay: 8,
      paymentDueDay: 28,
      creditLimit: "50000",
    });
    const firstId = await createFinancialAccount(userId, requestId, account);
    const repeatedId = await createFinancialAccount(userId, requestId, account);
    await db.$transaction(async (tx) => {
      const [posted, pending] = await tx.financialOperation.createManyAndReturn({
        data: [
          {
            userId,
            createdByUserId: userId,
            type: "RECONCILIATION_ADJUSTMENT",
            status: "POSTED",
            concept: "Ajuste publicado de verificación",
            amountMinor: 50_000n,
            occurredAt,
            postedAt: occurredAt,
            civilDate,
          },
          {
            userId,
            createdByUserId: userId,
            type: "RECONCILIATION_ADJUSTMENT",
            status: "PENDING",
            concept: "Ajuste pendiente de verificación",
            amountMinor: 99_999n,
            occurredAt,
            civilDate,
          },
        ],
      });
      await tx.accountMovement.createMany({
        data: [
          { userId, operationId: posted.id, accountId: firstId, kind: "ADJUSTMENT", amountMinor: 50_000n },
          { userId, operationId: pending.id, accountId: firstId, kind: "ADJUSTMENT", amountMinor: 99_999n },
        ],
      });
    });
    const listedAccounts = await listFinancialAccounts(userId);
    const [accountCount, cardConfigCount, idempotencyRecords, auditEvents] = await Promise.all([
      db.financialAccount.count({ where: { userId } }),
      db.creditCardConfig.count({ where: { userId } }),
      db.idempotencyRecord.findMany({ where: { userId, status: "COMPLETED" } }),
      db.auditEvent.findMany({ where: { userId } }),
    ]);

    let mismatchedRequestRejected = false;
    try {
      await createFinancialAccount(userId, requestId, { ...account, name: "Otro nombre" });
    } catch {
      mismatchedRequestRejected = true;
    }

    if (
      firstId !== repeatedId ||
      accountCount !== 1 ||
      cardConfigCount !== 1 ||
      idempotencyRecords.length !== 1 ||
      !idempotencyRecords[0]?.expiresAt ||
      idempotencyRecords[0].expiresAt <= idempotencyRecords[0].createdAt ||
      auditEvents.length !== 1 ||
      auditEvents[0]?.actorUserId !== userId ||
      auditEvents[0]?.entityType !== "FinancialAccount" ||
      auditEvents[0]?.entityId !== firstId ||
      auditEvents[0]?.action !== "CREATE" ||
      auditEvents[0]?.operationId !== null ||
      listedAccounts.length !== 1 ||
      listedAccounts[0]?.openingBalance !== "-$1,000.01 MXN" ||
      listedAccounts[0]?.currentBalance !== "-$500.01 MXN" ||
      !mismatchedRequestRejected
    ) {
      throw new Error("La creación idempotente de cuentas no cumplió su contrato.");
    }

    const secondaryAccount = buildFinancialAccount({
      name: "Cuenta secundaria",
      type: "CHECKING",
      institution: "Banca sintética",
      lastFour: "9876",
      openingBalance: "250.00",
    });
    const secondId = await createFinancialAccount(userId, uuid(2), secondaryAccount);

    const patch = {
      name: "Tarjeta principal",
      institution: "Banco renovado",
      lastFour: "4321",
      type: "CREDIT_CARD",
    } as const;
    const updatedId = await updateFinancialAccount(userId, uuid(3), firstId, patch);
    const repeatedUpdateId = await updateFinancialAccount(userId, uuid(3), firstId, patch);
    const updateAuditCount = await db.auditEvent.count({
      where: { userId, entityId: firstId, action: "UPDATE" },
    });
    const renamedAccount = await db.financialAccount.findUnique({
      where: { id: firstId },
      select: { name: true, institution: true, lastFour: true, status: true },
    });

    let duplicateNameRejected = false;
    try {
      await updateFinancialAccount(userId, uuid(4), firstId, { ...patch, name: "Cuenta secundaria" });
    } catch (error) {
      duplicateNameRejected = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    }

    let incompatibleTypeRejected = false;
    try {
      await updateFinancialAccount(userId, uuid(5), firstId, { ...patch, type: "CHECKING" });
    } catch (error) {
      incompatibleTypeRejected = error instanceof FinancialAccountRuleError;
    }

    await expectAccessError(
      () => updateFinancialAccount(foreignUserId, uuid(6), firstId, patch),
      "NOT_FOUND",
      "La edición desde otro propietario",
    );

    if (
      updatedId !== firstId ||
      repeatedUpdateId !== firstId ||
      updateAuditCount !== 1 ||
      renamedAccount?.name !== "Tarjeta principal" ||
      renamedAccount?.institution !== "Banco renovado" ||
      renamedAccount?.lastFour !== "4321" ||
      renamedAccount?.status !== "ACTIVE" ||
      !duplicateNameRejected ||
      !incompatibleTypeRejected
    ) {
      throw new Error("La edición de metadatos no cumplió su contrato.");
    }

    const archiveRace = await Promise.allSettled([
      archiveFinancialAccount(userId, uuid(7), firstId),
      archiveFinancialAccount(userId, uuid(8), firstId),
    ]);
    const archiveFulfilled = archiveRace.filter((result) => result.status === "fulfilled");
    const archiveRejection = archiveRace.find((result) => result.status === "rejected");
    const rejectedArchive = archiveRejection?.status === "rejected" ? archiveRejection.reason : undefined;
    const archiveAuditCount = await db.auditEvent.count({
      where: { userId, entityId: firstId, action: "ARCHIVE" },
    });
    const archiveRecordCount = await db.idempotencyRecord.count({
      where: { userId, scope: "financial-account:archive", status: "COMPLETED" },
    });

    if (
      archiveFulfilled.length !== 1 ||
      archiveRace.length !== 2 ||
      !(rejectedArchive instanceof FinancialAccountAccessError) ||
      rejectedArchive.reason !== "ALREADY_ARCHIVED" ||
      archiveAuditCount !== 1 ||
      archiveRecordCount !== 1
    ) {
      throw new Error("La carrera de archivado no produjo exactamente una mutación.");
    }

    await expectAccessError(
      () => updateFinancialAccount(userId, uuid(9), firstId, patch),
      "ARCHIVED",
      "La edición de una cuenta archivada",
    );
    await expectAccessError(
      () => createBasicFinancialOperation(userId, uuid(10), {
        type: "PURCHASE",
        concept: "Cargo sobre cuenta archivada",
        amount: "10.00",
        civilDate: "2026-11-18",
        accountId: firstId,
      }),
      "ARCHIVED",
      "La operación sobre una cuenta archivada",
    );
    await expectAccessError(
      () => archiveFinancialAccount(userId, uuid(11), firstId),
      "ALREADY_ARCHIVED",
      "El segundo archivado",
    );
    await expectAccessError(
      () => createBasicFinancialOperation(foreignUserId, uuid(12), {
        type: "PURCHASE",
        concept: "Cargo sobre cuenta ajena",
        amount: "10.00",
        civilDate: "2026-11-18",
        accountId: secondId,
      }),
      "NOT_FOUND",
      "La operación sobre una cuenta ajena",
    );

    const activeAfterArchive = await listFinancialAccounts(userId);
    const allAfterArchive = await listFinancialAccounts(userId, { includeArchived: true });
    const movementCount = await db.accountMovement.count({ where: { userId, accountId: firstId } });
    const operationOnActiveAccount = await createBasicFinancialOperation(userId, uuid(13), {
      type: "PURCHASE",
      concept: "Compra sobre cuenta activa",
      amount: "12.50",
      civilDate: "2026-11-18",
      accountId: secondId,
    });

    const archivedView = allAfterArchive.find((entry) => entry.id === firstId);
    const secondaryView = allAfterArchive.find((entry) => entry.id === secondId);

    if (
      activeAfterArchive.some((entry) => entry.id === firstId) ||
      !activeAfterArchive.some((entry) => entry.id === secondId) ||
      archivedView?.status !== "ARCHIVED" ||
      archivedView?.currentBalance !== "-$500.01 MXN" ||
      secondaryView?.status !== "ACTIVE" ||
      movementCount !== 2 ||
      !operationOnActiveAccount
    ) {
      throw new Error("El archivado no conservó el historial ni aisló la cuenta.");
    }

    const finalAudit = await db.auditEvent.findMany({
      where: { userId, entityType: "FinancialAccount" },
      select: { action: true, entityId: true },
    });
    const actionCounts = finalAudit.reduce<Record<string, number>>((counts, event) => {
      counts[event.action] = (counts[event.action] ?? 0) + 1;
      return counts;
    }, {});

    if (
      actionCounts.CREATE !== 2 ||
      actionCounts.UPDATE !== 1 ||
      actionCounts.ARCHIVE !== 1 ||
      finalAudit.some((event) => event.entityId !== firstId && event.action !== "CREATE")
    ) {
      throw new Error("La auditoría del ciclo de vida de cuentas no es completa.");
    }

    console.log(JSON.stringify({
      ok: true,
      oneAccountCreated: true,
      cardConfigCreated: true,
      accountCreationAuditedOnce: true,
      postedMovementIncludedInBalance: true,
      pendingMovementExcludedFromBalance: true,
      repeatedRequestReused: true,
      idempotencyExpires: true,
      mismatchedRequestRejected: true,
      metadataUpdateIdempotent: true,
      metadataUpdateAuditedOnce: true,
      duplicateNameRejected: true,
      incompatibleTypeChangeRejected: true,
      foreignAccountRejected: true,
      archiveRaceResolvedOnce: true,
      archivedKeepsHistory: true,
      archivedBlocksEdits: true,
      archivedBlocksOperations: true,
      foreignOperationRejected: true,
      activeAccountStillOperates: true,
      lifecycleAudited: true,
    }));
  } finally {
    await cleanup();
  }
}

verify()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "La verificación de cuentas falló.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
