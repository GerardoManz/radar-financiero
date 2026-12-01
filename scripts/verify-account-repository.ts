import "dotenv/config";

import { createFinancialAccount } from "../src/data/financial-accounts";
import { db } from "../src/lib/db";
import { buildFinancialAccount } from "../src/lib/financial-account";

const userId = "verification-account-owner";
const requestId = "00000000-0000-4000-8000-000000000001";

async function cleanup() {
  await db.idempotencyRecord.deleteMany({ where: { userId } });
  await db.creditCardConfig.deleteMany({ where: { userId } });
  await db.financialAccount.deleteMany({ where: { userId } });
  await db.user.deleteMany({ where: { id: userId } });
}

async function verify() {
  await cleanup();
  await db.user.create({
    data: { id: userId, name: "Account Verification", email: "account-verification@radar-financiero.local" },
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
    const [accountCount, cardConfigCount, idempotencyCount] = await Promise.all([
      db.financialAccount.count({ where: { userId } }),
      db.creditCardConfig.count({ where: { userId } }),
      db.idempotencyRecord.count({ where: { userId, status: "COMPLETED" } }),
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
      idempotencyCount !== 1 ||
      !mismatchedRequestRejected
    ) {
      throw new Error("La creación idempotente de cuentas no cumplió su contrato.");
    }

    console.log(JSON.stringify({
      ok: true,
      oneAccountCreated: true,
      cardConfigCreated: true,
      repeatedRequestReused: true,
      mismatchedRequestRejected: true,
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
