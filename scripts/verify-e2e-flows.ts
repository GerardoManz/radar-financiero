import "dotenv/config";

import { createFinancialAccount } from "../src/data/financial-accounts";
import {
  createBasicFinancialOperation,
  createCardPaymentOperation,
  createMsiPurchaseOperation,
  createRefundOperation,
  listUserInstallmentPlans,
  reverseFinancialOperation,
  savePurchaseSplits,
} from "../src/data/financial-operations";
import { createUserMonthlyClose } from "../src/data/monthly-closes";
import {
  createUserSubscription,
  listUserSubscriptions,
  transitionUserSubscriptionStatus,
  updateUserSubscriptionPrice,
} from "../src/data/subscriptions";
import { ensureUserOnboarding } from "../src/data/user-onboarding";
import { getUserSettingsDto, updateUserSettings } from "../src/data/user-settings";
import { db } from "../src/lib/db";
import { buildFinancialAccount } from "../src/lib/financial-account";

const e2eUserId = "e2e-verification-user";

async function cleanup() {
  await db.$transaction(async (tx) => {
    await tx.auditEvent.deleteMany({ where: { userId: e2eUserId } });
    await tx.paymentApplication.deleteMany({ where: { userId: e2eUserId } });
    await tx.payment.deleteMany({ where: { userId: e2eUserId } });
    await tx.installment.deleteMany({ where: { userId: e2eUserId } });
    await tx.installmentPlan.deleteMany({ where: { userId: e2eUserId } });
    await tx.refund.deleteMany({ where: { userId: e2eUserId } });
    await tx.purchaseSplit.deleteMany({ where: { userId: e2eUserId } });
    await tx.purchaseDetail.deleteMany({ where: { userId: e2eUserId } });
    await tx.accountMovement.deleteMany({ where: { userId: e2eUserId } });
    await tx.monthlyCloseOperation.deleteMany({ where: { userId: e2eUserId } });
    await tx.monthlyClose.deleteMany({ where: { userId: e2eUserId } });
    await tx.subscriptionOccurrence.deleteMany({ where: { userId: e2eUserId } });
    await tx.subscriptionPrice.deleteMany({ where: { userId: e2eUserId } });
    await tx.subscription.deleteMany({ where: { userId: e2eUserId } });
    await tx.budget.deleteMany({ where: { userId: e2eUserId } });
    await tx.goal.deleteMany({ where: { userId: e2eUserId } });
    await tx.financialOperation.deleteMany({ where: { userId: e2eUserId } });
    await tx.idempotencyRecord.deleteMany({ where: { userId: e2eUserId } });
    await tx.creditCardConfig.deleteMany({ where: { userId: e2eUserId } });
    await tx.financialAccount.deleteMany({ where: { userId: e2eUserId } });
    await tx.merchant.deleteMany({ where: { userId: e2eUserId } });
    await tx.subcategory.deleteMany({ where: { userId: e2eUserId } });
    await tx.category.deleteMany({ where: { userId: e2eUserId } });
    await tx.userSettings.deleteMany({ where: { userId: e2eUserId } });
    await tx.session.deleteMany({ where: { userId: e2eUserId } });
    await tx.account.deleteMany({ where: { userId: e2eUserId } });
    await tx.user.deleteMany({ where: { id: e2eUserId } });
  });
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`E2E assertion failed: ${message}`);
  }
}

async function run() {
  await cleanup();

  await db.user.create({
    data: {
      id: e2eUserId,
      name: "Usuario E2E",
      email: "e2e-verification@radar-financiero.local",
    },
  });

  try {
    // 1. Onboarding creates default user settings + starter MX categories
    await ensureUserOnboarding(e2eUserId);
    const [initialSettings, starterCategories] = await Promise.all([
      db.userSettings.findUnique({ where: { userId: e2eUserId } }),
      db.category.findMany({ where: { userId: e2eUserId } }),
    ]);
    assert(initialSettings?.antExpenseThresholdMinor === 15000n, "Onboarding debe crear UserSettings con umbral 15000");
    assert(starterCategories.length >= 10, "Onboarding debe crear categorías base MX");

    // 2. Create checking account + credit card account
    const parsedChecking = buildFinancialAccount({
      name: "Cuenta Nómina E2E",
      type: "CHECKING",
      institution: "BBVA",
      openingBalance: "0.00",
    });
    const checkingAccountId = await createFinancialAccount(e2eUserId, "e2e-checking-create", parsedChecking);
    assert(typeof checkingAccountId === "string" && checkingAccountId.length > 0, "Cuenta bancaria debe crearse");

    const parsedCard = buildFinancialAccount({
      name: "Nu E2E",
      type: "CREDIT_CARD",
      institution: "Nu México",
      lastFour: "9876",
      openingBalance: "0.00",
      statementDay: 12,
      paymentDueDay: 2,
      creditLimit: "25000.00",
    });
    const cardAccountId = await createFinancialAccount(e2eUserId, "e2e-card-create", parsedCard);
    assert(typeof cardAccountId === "string" && cardAccountId.length > 0, "Tarjeta debe crearse");

    // 3. Subscriptions CRUD + status transition + price history
    const subId = await createUserSubscription(e2eUserId, "e2e-sub-create", {
      name: "Spotify Duo E2E",
      pillar: "music",
      amount: "169.00",
      frequency: "MONTHLY",
      nextChargeDate: "2026-12-01",
      paymentAccountId: cardAccountId,
    });
    await transitionUserSubscriptionStatus(e2eUserId, "e2e-sub-pause", subId, "PAUSED");
    await transitionUserSubscriptionStatus(e2eUserId, "e2e-sub-resume", subId, "ACTIVE");
    await updateUserSubscriptionPrice(e2eUserId, "e2e-sub-price", subId, "189.00", "2026-12-01");

    const subs = await listUserSubscriptions(e2eUserId);
    const updatedSub = subs.find((s) => s.id === subId);
    assert(updatedSub?.status === "ACTIVE", "Suscripción debe volver a ACTIVE");
    assert(updatedSub?.amountMinor === "18900", "Precio actualizado debe ser 18900 centavos");
    assert((updatedSub?.priceChangesCount ?? 0) >= 1, "Debe registrar historial de precio");

    // 4. Auto-classified purchase + ticket splits + ant-expense detection
    const coffeeOpId = await createBasicFinancialOperation(e2eUserId, "e2e-purchase-oxxo", {
      type: "PURCHASE",
      concept: "Café OXXO mañana",
      amount: "85.00",
      civilDate: "2026-11-10",
      accountId: cardAccountId,
    });
    const coffeeDetail = await db.purchaseDetail.findUnique({
      where: { operationId: coffeeOpId },
      include: { category: true, merchant: true },
    });
    assert(coffeeDetail?.isAntExpenseCandidate === true, "Café OXXO $85 debe marcarse como gasto hormiga");
    assert(coffeeDetail?.classificationPending === false, "Auto-clasificación debe completar classificationPending=false");

    const superOpId = await createBasicFinancialOperation(e2eUserId, "e2e-purchase-walmart", {
      type: "PURCHASE",
      concept: "Walmart supermercado semanal",
      amount: "1000.00",
      civilDate: "2026-11-12",
      accountId: cardAccountId,
    });
    await savePurchaseSplits(e2eUserId, "e2e-splits-walmart", superOpId, [
      { description: "Despensa", amount: "700.00" },
      { description: "Farmacia", amount: "300.00" },
    ]);
    const splits = await db.purchaseSplit.findMany({ where: { userId: e2eUserId, operationId: superOpId } });
    assert(splits.length === 2, "Debe guardar exactamente 2 splits");
    assert(
      splits.reduce((acc, s) => acc + s.amountMinor, 0n) === 100000n,
      "La suma de splits debe conciliar exactamente con 100000 centavos",
    );

    // 5. Partial refund + reject over-refund
    await createRefundOperation(e2eUserId, "e2e-refund-1", {
      originalOperationId: superOpId,
      concept: "Devolución artículo Walmart",
      amount: "250.00",
      civilDate: "2026-11-13",
    });

    let overRefundBlocked = false;
    try {
      await createRefundOperation(e2eUserId, "e2e-refund-over", {
        originalOperationId: superOpId,
        concept: "Devolución excesiva",
        amount: "800.00",
        civilDate: "2026-11-14",
      });
    } catch {
      overRefundBlocked = true;
    }
    assert(overRefundBlocked, "Devolución superior al remanente de la compra debe rechazarse");

    // 6. MSI purchase (3 cuotas of $1000.00 -> $333.34, $333.33, $333.33) + FIFO payment ($500.00)
    await createBasicFinancialOperation(e2eUserId, "e2e-income-1", {
      type: "INCOME",
      concept: "Nómina quincenal E2E",
      amount: "15000.00",
      civilDate: "2026-11-01",
      accountId: checkingAccountId,
    });

    await createMsiPurchaseOperation(e2eUserId, "e2e-msi-1", {
      concept: "Monitor 4K MSI E2E",
      amount: "1000.00",
      civilDate: "2026-11-05",
      installmentCount: 3,
      creditAccountId: cardAccountId,
    });

    await createCardPaymentOperation(e2eUserId, "e2e-card-pay-fifo", {
      concept: "Abono TDC Nu E2E",
      amount: "500.00",
      civilDate: "2026-11-20",
      sourceAccountId: checkingAccountId,
      creditAccountId: cardAccountId,
      applyToInstallments: true,
    });

    const plans = await listUserInstallmentPlans(e2eUserId);
    assert(plans.length === 1, "Debe existir 1 plan MSI activo");
    assert(plans[0].installments[0]?.status === "PAID", "Cuota #1 ($333.34) debe quedar PAID vía FIFO");
    assert(
      plans[0].installments[1]?.status === "PARTIALLY_PAID",
      "Cuota #2 ($333.33) debe quedar PARTIALLY_PAID con el remanente ($166.66)",
    );
    assert(plans[0].installments[2]?.status === "SCHEDULED", "Cuota #3 debe permanecer SCHEDULED");

    const applications = await db.paymentApplication.findMany({ where: { userId: e2eUserId } });
    assert(applications.length === 2, "Debe haber 2 aplicaciones FIFO en PaymentApplication");
    assert(
      applications.reduce((acc, item) => acc + item.amountMinor, 0n) === 50000n,
      "Total aplicado a cuotas MSI debe ser exactamente 50000 centavos",
    );

    // 7. Monthly close locks operations against reversal
    await createUserMonthlyClose(e2eUserId, "e2e-close-2026-11", "2026-11");
    let lockedReversalBlocked = false;
    try {
      await reverseFinancialOperation(e2eUserId, "e2e-reverse-locked", coffeeOpId);
    } catch {
      lockedReversalBlocked = true;
    }
    assert(lockedReversalBlocked, "Operación incluida en cierre mensual debe bloquear reversos");

    // 8. User settings update + readback
    await updateUserSettings(e2eUserId, "e2e-settings-1", {
      name: "Gerardo E2E",
      timezone: "America/Monterrey",
      antExpenseThreshold: "220.50",
    });
    const settingsDto = await getUserSettingsDto(e2eUserId);
    assert(settingsDto.name === "Gerardo E2E", "Nombre de usuario debe actualizarse");
    assert(settingsDto.timezone === "America/Monterrey", "Zona horaria debe actualizarse");
    assert(settingsDto.antExpenseThresholdMinor === "22050", "Umbral hormiga debe ser 22050 centavos");

    console.log("E2E verification passed: onboarding, card, subscriptions, auto-classification, splits, refund, MSI FIFO payment, monthly close lock, and settings.");
  } finally {
    await cleanup();
    await db.$disconnect();
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
