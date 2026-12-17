import "dotenv/config";

import { getUserAnalytics } from "../src/data/analytics";
import { createFinancialAccount } from "../src/data/financial-accounts";
import {
  createBasicFinancialOperation,
  createCardPaymentOperation,
  createMsiPurchaseOperation,
  createRefundOperation,
  listRecentOperations,
  listUserInstallmentPlans,
  replaceFinancialOperation,
  reverseFinancialOperation,
  savePurchaseSplits,
} from "../src/data/financial-operations";
import { createUserMonthlyClose } from "../src/data/monthly-closes";
import { createUserBudget, listUserPlanning } from "../src/data/planning";
import {
  createUserSubscription,
  listUserSubscriptions,
  recordUserSubscriptionPayment,
  transitionUserSubscriptionStatus,
  updateUserSubscriptionPrice,
} from "../src/data/subscriptions";
import { ensureUserOnboarding } from "../src/data/user-onboarding";
import { getUserSettingsDto, getUserTimezone, updateUserSettings } from "../src/data/user-settings";
import { db } from "../src/lib/db";
import { buildFinancialAccount } from "../src/lib/financial-account";
import { decimalToMinor, minorFromJson } from "../src/lib/money";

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

    const futureSubId = await createUserSubscription(e2eUserId, "e2e-sub-future-create", {
      name: "Servicio futuro E2E",
      pillar: "essentials",
      amount: "100.00",
      frequency: "MONTHLY",
      nextChargeDate: "2099-01-15",
      paymentAccountId: checkingAccountId,
    });
    await updateUserSubscriptionPrice(
      e2eUserId,
      "e2e-sub-future-price",
      futureSubId,
      "125.00",
      "2099-01-15",
    );
    const futureSub = (await listUserSubscriptions(e2eUserId)).find((item) => item.id === futureSubId);
    const futureForecast = await db.subscriptionOccurrence.findFirst({
      where: { userId: e2eUserId, subscriptionId: futureSubId, status: "FORECAST" },
    });
    const futurePriceHistory = await db.subscriptionPrice.findMany({
      where: { userId: e2eUserId, subscriptionId: futureSubId },
      orderBy: { effectiveFrom: "asc" },
    });
    assert(futureSub?.amountMinor === "10000", "FIN-07: una vigencia futura no debe alterar el precio actual");
    assert(futureForecast?.amountMinor === 12500n, "FIN-07: la proyección desde la vigencia debe usar el nuevo precio");
    assert(
      futurePriceHistory.length === 1 && futurePriceHistory[0]?.amountMinor === 12500n,
      "FIN-07: actualizar la misma fecha efectiva debe conservar un único intervalo",
    );

    // 3b. 1-click idempotent subscription payment + automatic nextChargeDate advance
    const subPayment = await recordUserSubscriptionPayment(e2eUserId, "e2e-sub-pay-1", subId, "2026-11-15");
    const subPaymentReplay = await recordUserSubscriptionPayment(e2eUserId, "e2e-sub-pay-1", subId, "2026-11-15");
    assert(subPayment.operationId === subPaymentReplay.operationId, "Pago de suscripción debe ser idempotente");
    assert(subPayment.nextChargeDate === "2027-01-01", "Próximo cobro mensual debe avanzar de 2026-12-01 a 2027-01-01");
    const confirmedOcc = await db.subscriptionOccurrence.findFirst({
      where: { userId: e2eUserId, subscriptionId: subId, status: "CONFIRMED", operationId: subPayment.operationId },
    });
    const forecastOcc = await db.subscriptionOccurrence.findFirst({
      where: { userId: e2eUserId, subscriptionId: subId, status: "FORECAST", periodKey: "2027-01" },
    });
    assert(Boolean(confirmedOcc), "Debe confirmar la ocurrencia pagada con su operationId");
    assert(Boolean(forecastOcc), "Debe programar la siguiente ocurrencia FORECAST");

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

    // 4b. Idempotency hash includes splits (FIN-04)
    const splitPurchaseReq = {
      type: "PURCHASE" as const,
      concept: "Compra con splits idempotencia",
      amount: "400.00",
      civilDate: "2026-11-12",
      accountId: cardAccountId,
      splits: [
        { description: "Despensa", amount: "250.00" },
        { description: "Limpieza", amount: "150.00" },
      ],
    };
    const splitPurchaseId = await createBasicFinancialOperation(
      e2eUserId,
      "e2e-purchase-splits-hash",
      splitPurchaseReq,
    );
    let splitHashConflict = false;
    try {
      await createBasicFinancialOperation(e2eUserId, "e2e-purchase-splits-hash", {
        ...splitPurchaseReq,
        splits: [
          { description: "Despensa", amount: "200.00" },
          { description: "Limpieza", amount: "200.00" },
        ],
      });
    } catch {
      splitHashConflict = true;
    }
    assert(splitHashConflict, "FIN-04: cambiar splits con mismo requestId debe rechazar por conflicto de idempotencia");

    // 5. Partial refund + reject over-refund + FIN-02 (refund != replacement) + FIN-06 (reversing refund restores capacity)
    const refund1Id = await createRefundOperation(e2eUserId, "e2e-refund-1", {
      originalOperationId: superOpId,
      concept: "Devolución artículo Walmart",
      amount: "250.00",
      civilDate: "2026-11-13",
    });

    const opsAfterRefund = await listRecentOperations(e2eUserId);
    const superRow = opsAfterRefund.find((row) => row.id === superOpId);
    assert(superRow?.replacementId === null, "FIN-02: una devolución nunca debe marcarse como replacementId");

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

    // FIN-06: reversing a refund restores refundable capacity
    await reverseFinancialOperation(e2eUserId, "e2e-reverse-refund-1", refund1Id);
    await createRefundOperation(e2eUserId, "e2e-refund-after-reverse", {
      originalOperationId: superOpId,
      concept: "Nueva devolución Walmart tras reverso",
      amount: "800.00",
      civilDate: "2026-11-14",
    });

    // FIN-02: a purchase with a partial refund can still be legitimately replaced (not blocked as existing replacement)
    await createRefundOperation(e2eUserId, "e2e-refund-split-purchase", {
      originalOperationId: splitPurchaseId,
      concept: "Devolución parcial antes de reemplazo",
      amount: "100.00",
      civilDate: "2026-11-14",
    });
    const replacedId = await replaceFinancialOperation(
      e2eUserId,
      "e2e-replace-after-refund",
      splitPurchaseId,
      {
        kind: "basic",
        request: {
          type: "PURCHASE",
          concept: "Compra corregida tras devolución",
          amount: "400.00",
          civilDate: "2026-11-12",
          accountId: cardAccountId,
        },
      },
    );
    assert(typeof replacedId === "string" && replacedId.length > 0, "FIN-02: compra con devolución debe poder reemplazarse");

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

    const fifoPaymentId = await createCardPaymentOperation(e2eUserId, "e2e-card-pay-fifo", {
      concept: "Abono TDC Nu E2E",
      amount: "500.00",
      civilDate: "2026-11-20",
      sourceAccountId: checkingAccountId,
      creditAccountId: cardAccountId,
      applyToInstallments: true,
    });

    // FIN-04: changing applyToInstallments with same requestId must conflict
    let paymentFlagConflict = false;
    try {
      await createCardPaymentOperation(e2eUserId, "e2e-card-pay-fifo", {
        concept: "Abono TDC Nu E2E",
        amount: "500.00",
        civilDate: "2026-11-20",
        sourceAccountId: checkingAccountId,
        creditAccountId: cardAccountId,
        applyToInstallments: false,
      });
    } catch {
      paymentFlagConflict = true;
    }
    assert(paymentFlagConflict, "FIN-04: cambiar applyToInstallments con mismo requestId debe rechazar por conflicto");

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

    // FIN-01: Reversing the applied card payment must neutralize PaymentApplication and restore installments to SCHEDULED
    await reverseFinancialOperation(e2eUserId, "e2e-reverse-fifo-pay", fifoPaymentId);
    const reversedPaymentRecord = await db.payment.findUnique({ where: { operationId: fifoPaymentId } });
    assert(reversedPaymentRecord?.status === "VOIDED", "FIN-01: Payment debe pasar a VOIDED tras revertir");
    const appsAfterPayReverse = await db.paymentApplication.findMany({ where: { userId: e2eUserId } });
    assert(appsAfterPayReverse.length === 0, "FIN-01: PaymentApplication debe limpiarse al revertir pago");
    const plansAfterPayReverse = await listUserInstallmentPlans(e2eUserId);
    assert(
      plansAfterPayReverse[0]?.installments.every((inst) => inst.status === "SCHEDULED"),
      "FIN-01: todas las cuotas MSI deben restaurar status=SCHEDULED tras revertir el pago",
    );

    // FIN-01: Reversing an MSI purchase cancels its installments so future card payments cannot apply to them
    const msiToCancelId = await createMsiPurchaseOperation(e2eUserId, "e2e-msi-to-cancel", {
      concept: "Silla MSI cancelable",
      amount: "600.00",
      civilDate: "2026-11-04",
      installmentCount: 3,
      creditAccountId: cardAccountId,
    });
    await reverseFinancialOperation(e2eUserId, "e2e-reverse-msi-2", msiToCancelId);
    const canceledInstallments = await db.installment.findMany({
      where: { userId: e2eUserId, plan: { purchaseOperationId: msiToCancelId } },
    });
    assert(
      canceledInstallments.length === 3 && canceledInstallments.every((inst) => inst.status === "CANCELED"),
      "FIN-01: revertir compra MSI debe cancelar todas sus cuotas",
    );

    // Re-apply a fresh $500 payment and verify it applies ONLY to active MSI #1, ignoring canceled MSI #2
    await createCardPaymentOperation(e2eUserId, "e2e-card-pay-fifo-2", {
      concept: "Abono TDC Nu E2E #2",
      amount: "500.00",
      civilDate: "2026-11-21",
      sourceAccountId: checkingAccountId,
      creditAccountId: cardAccountId,
      applyToInstallments: true,
    });
    const plansFinal = await listUserInstallmentPlans(e2eUserId);
    assert(plansFinal.length === 1, "Solo debe haber 1 plan MSI activo");
    assert(plansFinal[0]?.installments[0]?.status === "PAID", "Pago nuevo debe aplicarse al plan MSI vigente");

    // FIN-08: Analytics category breakdown must reconcile with net recognized consumption (after refunds)
    const analytics = await getUserAnalytics(e2eUserId);
    const categorySumMinor = analytics.categoryBreakdown.reduce(
      (sum, item) => sum + decimalToMinor(item.decimalAmount),
      0n,
    );
    assert(
      categorySumMinor === minorFromJson(analytics.perspectives.recognizedConsumptionMinor),
      `FIN-08: suma de categorías (${categorySumMinor}) debe conciliar con consumo neto (${analytics.perspectives.recognizedConsumptionMinor})`,
    );

    // 6b. Real budget vs net monthly consumption alerts + server pagination (DATA-01)
    await createUserBudget(e2eUserId, "e2e-budget-music", {
      name: "Música Nov E2E",
      limitAmount: "200.00",
      startsOn: "2026-11-01",
      categorySlug: "musica",
    });
    await createUserBudget(e2eUserId, "e2e-budget-total", {
      name: "Tope Nov E2E",
      limitAmount: "1500.00",
      startsOn: "2026-11-01",
    });
    const novPlanning = await listUserPlanning(e2eUserId, "2026-11");
    const musicBudget = novPlanning.budgets.find((b) => b.name === "Música Nov E2E");
    const totalBudget = novPlanning.budgets.find((b) => b.name === "Tope Nov E2E");
    assert(
      musicBudget?.alertLevel === "warning" && musicBudget.usagePercent >= 80,
      "Presupuesto Música ($189 de $200 = 95%) debe disparar alerta warning (>=80%)",
    );
    assert(
      totalBudget?.alertLevel === "exceeded" && totalBudget.exceededByFormatted !== null,
      "Presupuesto Total ($1500 tope vs >$1800 consumo neto) debe disparar alerta exceeded (>=100%)",
    );

    const page1 = await listRecentOperations(e2eUserId, { skip: 0, take: 3 });
    const page2 = await listRecentOperations(e2eUserId, { skip: 3, take: 3 });
    assert(page1.length === 3 && page2.length === 3, "DATA-01: paginación debe entregar páginas consecutivas");
    assert(
      !page1.some((op) => page2.some((other) => other.id === op.id)),
      "DATA-01: páginas consecutivas no deben repetir operaciones",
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

    // 8. User settings update + ARC-01 timezone readback
    await updateUserSettings(e2eUserId, "e2e-settings-1", {
      name: "Gerardo E2E",
      timezone: "America/Monterrey",
      antExpenseThreshold: "220.50",
    });
    const settingsDto = await getUserSettingsDto(e2eUserId);
    const resolvedTz = await getUserTimezone(e2eUserId);
    assert(settingsDto.name === "Gerardo E2E", "Nombre de usuario debe actualizarse");
    assert(settingsDto.timezone === "America/Monterrey", "Zona horaria debe actualizarse");
    assert(resolvedTz === "America/Monterrey", "ARC-01: getUserTimezone debe devolver la zona configurada");
    assert(settingsDto.antExpenseThresholdMinor === "22050", "Umbral hormiga debe ser 22050 centavos");

    console.log("E2E verification passed: onboarding, card, subscriptions, auto-classification, splits, FIN-01/02/04/06/07/08, ARC-01, monthly close lock, and settings.");
  } finally {
    await cleanup();
    await db.$disconnect();
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
