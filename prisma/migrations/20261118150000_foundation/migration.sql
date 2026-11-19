-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('MXN');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('CASH', 'CHECKING', 'SAVINGS', 'CREDIT_CARD', 'INVESTMENT');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "OperationType" AS ENUM ('INCOME', 'PURCHASE', 'TRANSFER', 'CARD_PAYMENT', 'SAVINGS_CONTRIBUTION', 'OPENING_BALANCE', 'RECONCILIATION_ADJUSTMENT', 'REFUND', 'REVERSAL');

-- CreateEnum
CREATE TYPE "OperationStatus" AS ENUM ('PENDING', 'POSTED', 'VOIDED', 'REVERSED');

-- CreateEnum
CREATE TYPE "MovementKind" AS ENUM ('CASH_IN', 'CASH_OUT', 'TRANSFER_IN', 'TRANSFER_OUT', 'CREDIT_CHARGE', 'CREDIT_PAYMENT', 'REFUND', 'ADJUSTMENT', 'OPENING_BALANCE');

-- CreateEnum
CREATE TYPE "Necessity" AS ENUM ('NEED', 'WANT', 'SAVING_INVESTMENT', 'PENDING_CLASSIFICATION');

-- CreateEnum
CREATE TYPE "RecurrenceKind" AS ENUM ('ONE_TIME', 'RECURRING', 'PENDING_CLASSIFICATION');

-- CreateEnum
CREATE TYPE "FinancingMode" AS ENUM ('CASH', 'DEBIT', 'CREDIT_SINGLE_PAYMENT', 'MSI', 'PENDING_CLASSIFICATION');

-- CreateEnum
CREATE TYPE "SubscriptionFrequency" AS ENUM ('MONTHLY', 'ANNUAL');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'CANCELED');

-- CreateEnum
CREATE TYPE "OccurrenceStatus" AS ENUM ('FORECAST', 'CONFIRMED', 'RECONCILED', 'SKIPPED', 'CANCELED');

-- CreateEnum
CREATE TYPE "InstallmentStatus" AS ENUM ('SCHEDULED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'POSTED', 'VOIDED');

-- CreateEnum
CREATE TYPE "BudgetPeriod" AS ENUM ('MONTHLY', 'ANNUAL');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELED');

-- CreateEnum
CREATE TYPE "CloseStatus" AS ENUM ('CLOSED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "IdempotencyStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "userId" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/Mexico_City',
    "functionalCurrency" "Currency" NOT NULL DEFAULT 'MXN',
    "antExpenseThresholdMinor" BIGINT NOT NULL DEFAULT 15000,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "FinancialAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AccountType" NOT NULL,
    "institution" TEXT,
    "lastFour" TEXT,
    "currency" "Currency" NOT NULL DEFAULT 'MXN',
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "openingBalanceMinor" BIGINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditCardConfig" (
    "accountId" TEXT NOT NULL,
    "statementDay" INTEGER NOT NULL,
    "paymentDueDay" INTEGER NOT NULL,
    "creditLimitMinor" BIGINT,
    "firstInstallmentRule" TEXT NOT NULL DEFAULT 'NEXT_STATEMENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditCardConfig_pkey" PRIMARY KEY ("accountId")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subcategory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subcategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Merchant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "isUnspecified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Merchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialOperation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "OperationType" NOT NULL,
    "status" "OperationStatus" NOT NULL DEFAULT 'POSTED',
    "concept" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MXN',
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "postedAt" TIMESTAMP(3),
    "civilDate" DATE NOT NULL,
    "notes" TEXT,
    "sourceOperationId" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialOperation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountMovement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "kind" "MovementKind" NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MXN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseDetail" (
    "operationId" TEXT NOT NULL,
    "categoryId" TEXT,
    "subcategoryId" TEXT,
    "merchantId" TEXT,
    "necessity" "Necessity" NOT NULL DEFAULT 'PENDING_CLASSIFICATION',
    "recurrence" "RecurrenceKind" NOT NULL DEFAULT 'PENDING_CLASSIFICATION',
    "financingMode" "FinancingMode" NOT NULL DEFAULT 'PENDING_CLASSIFICATION',
    "isAntExpenseCandidate" BOOLEAN NOT NULL DEFAULT false,
    "antExpenseConfirmed" BOOLEAN,
    "antExpenseReason" TEXT,
    "classificationPending" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "PurchaseDetail_pkey" PRIMARY KEY ("operationId")
);

-- CreateTable
CREATE TABLE "PurchaseSplit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "categoryId" TEXT,
    "subcategoryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PurchaseSplit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationTag" (
    "operationId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "OperationTag_pkey" PRIMARY KEY ("operationId","tagId")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "merchantId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "subcategoryId" TEXT,
    "paymentAccountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MXN',
    "frequency" "SubscriptionFrequency" NOT NULL,
    "nextChargeDate" DATE NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "canceledAt" TIMESTAMP(3),
    "reportedUsage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionPrice" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "effectiveFrom" DATE NOT NULL,
    "effectiveTo" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionOccurrence" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "dueDate" DATE NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "status" "OccurrenceStatus" NOT NULL DEFAULT 'FORECAST',
    "operationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubscriptionOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstallmentPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purchaseOperationId" TEXT NOT NULL,
    "creditAccountId" TEXT NOT NULL,
    "principalMinor" BIGINT NOT NULL,
    "installmentCount" INTEGER NOT NULL,
    "firstInstallmentDate" DATE NOT NULL,
    "scheduleEstimated" BOOLEAN NOT NULL DEFAULT false,
    "residualAllocationPolicy" TEXT NOT NULL DEFAULT 'EARLIEST_INSTALLMENTS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstallmentPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Installment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "installmentNo" INTEGER NOT NULL,
    "dueDate" DATE NOT NULL,
    "principalMinor" BIGINT NOT NULL,
    "paidMinor" BIGINT NOT NULL DEFAULT 0,
    "status" "InstallmentStatus" NOT NULL DEFAULT 'SCHEDULED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Installment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "creditAccountId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'POSTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "installmentId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "originalOperationId" TEXT NOT NULL,
    "refundOperationId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "period" "BudgetPeriod" NOT NULL DEFAULT 'MONTHLY',
    "categoryId" TEXT,
    "subcategoryId" TEXT,
    "limitMinor" BIGINT NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetMinor" BIGINT NOT NULL,
    "contributedMinor" BIGINT NOT NULL DEFAULT 0,
    "targetDate" DATE,
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyClose" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "CloseStatus" NOT NULL DEFAULT 'CLOSED',
    "rulesVersion" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "closedByUserId" TEXT NOT NULL,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonthlyClose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyCloseOperation" (
    "closeId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "MonthlyCloseOperation_pkey" PRIMARY KEY ("closeId","operationId")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "operationId" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdempotencyRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "status" "IdempotencyStatus" NOT NULL DEFAULT 'PROCESSING',
    "response" JSONB,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IdempotencyRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemoSeedRun" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "seedKey" TEXT NOT NULL,
    "referenceDate" DATE NOT NULL,
    "operationCount" INTEGER NOT NULL,
    "controlTotals" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DemoSeedRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON "Account"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- CreateIndex
CREATE INDEX "FinancialAccount_userId_status_idx" ON "FinancialAccount"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialAccount_id_userId_key" ON "FinancialAccount"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialAccount_userId_name_key" ON "FinancialAccount"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_id_userId_key" ON "Category"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_slug_key" ON "Category"("userId", "slug");

-- CreateIndex
CREATE INDEX "Subcategory_userId_categoryId_idx" ON "Subcategory"("userId", "categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "Subcategory_id_userId_key" ON "Subcategory"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Subcategory_categoryId_slug_key" ON "Subcategory"("categoryId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Merchant_id_userId_key" ON "Merchant"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Merchant_userId_normalizedName_key" ON "Merchant"("userId", "normalizedName");

-- CreateIndex
CREATE INDEX "FinancialOperation_userId_civilDate_type_status_idx" ON "FinancialOperation"("userId", "civilDate", "type", "status");

-- CreateIndex
CREATE INDEX "FinancialOperation_userId_occurredAt_idx" ON "FinancialOperation"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "FinancialOperation_sourceOperationId_idx" ON "FinancialOperation"("sourceOperationId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialOperation_id_userId_key" ON "FinancialOperation"("id", "userId");

-- CreateIndex
CREATE INDEX "AccountMovement_userId_accountId_idx" ON "AccountMovement"("userId", "accountId");

-- CreateIndex
CREATE INDEX "AccountMovement_userId_operationId_idx" ON "AccountMovement"("userId", "operationId");

-- CreateIndex
CREATE UNIQUE INDEX "AccountMovement_operationId_accountId_kind_key" ON "AccountMovement"("operationId", "accountId", "kind");

-- CreateIndex
CREATE INDEX "PurchaseSplit_userId_operationId_idx" ON "PurchaseSplit"("userId", "operationId");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_id_userId_key" ON "Tag"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_userId_name_key" ON "Tag"("userId", "name");

-- CreateIndex
CREATE INDEX "Subscription_userId_status_nextChargeDate_idx" ON "Subscription"("userId", "status", "nextChargeDate");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_id_userId_key" ON "Subscription"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_userId_name_key" ON "Subscription"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionPrice_subscriptionId_effectiveFrom_key" ON "SubscriptionPrice"("subscriptionId", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionOccurrence_operationId_key" ON "SubscriptionOccurrence"("operationId");

-- CreateIndex
CREATE INDEX "SubscriptionOccurrence_userId_dueDate_status_idx" ON "SubscriptionOccurrence"("userId", "dueDate", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionOccurrence_subscriptionId_periodKey_key" ON "SubscriptionOccurrence"("subscriptionId", "periodKey");

-- CreateIndex
CREATE UNIQUE INDEX "InstallmentPlan_purchaseOperationId_key" ON "InstallmentPlan"("purchaseOperationId");

-- CreateIndex
CREATE INDEX "InstallmentPlan_userId_creditAccountId_idx" ON "InstallmentPlan"("userId", "creditAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "InstallmentPlan_id_userId_key" ON "InstallmentPlan"("id", "userId");

-- CreateIndex
CREATE INDEX "Installment_userId_dueDate_status_idx" ON "Installment"("userId", "dueDate", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Installment_planId_installmentNo_key" ON "Installment"("planId", "installmentNo");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_operationId_key" ON "Payment"("operationId");

-- CreateIndex
CREATE INDEX "Payment_userId_paidAt_idx" ON "Payment"("userId", "paidAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_id_userId_key" ON "Payment"("id", "userId");

-- CreateIndex
CREATE INDEX "PaymentApplication_userId_installmentId_idx" ON "PaymentApplication"("userId", "installmentId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentApplication_paymentId_installmentId_key" ON "PaymentApplication"("paymentId", "installmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_refundOperationId_key" ON "Refund"("refundOperationId");

-- CreateIndex
CREATE INDEX "Refund_userId_originalOperationId_idx" ON "Refund"("userId", "originalOperationId");

-- CreateIndex
CREATE UNIQUE INDEX "Budget_userId_name_startsOn_key" ON "Budget"("userId", "name", "startsOn");

-- CreateIndex
CREATE UNIQUE INDEX "Goal_userId_name_key" ON "Goal"("userId", "name");

-- CreateIndex
CREATE INDEX "MonthlyClose_userId_periodKey_status_idx" ON "MonthlyClose"("userId", "periodKey", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyClose_userId_periodKey_version_key" ON "MonthlyClose"("userId", "periodKey", "version");

-- CreateIndex
CREATE INDEX "AuditEvent_userId_entityType_entityId_occurredAt_idx" ON "AuditEvent"("userId", "entityType", "entityId", "occurredAt");

-- CreateIndex
CREATE INDEX "IdempotencyRecord_expiresAt_idx" ON "IdempotencyRecord"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "IdempotencyRecord_userId_scope_key_key" ON "IdempotencyRecord"("userId", "scope", "key");

-- CreateIndex
CREATE UNIQUE INDEX "DemoSeedRun_userId_seedKey_key" ON "DemoSeedRun"("userId", "seedKey");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialAccount" ADD CONSTRAINT "FinancialAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditCardConfig" ADD CONSTRAINT "CreditCardConfig_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subcategory" ADD CONSTRAINT "Subcategory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subcategory" ADD CONSTRAINT "Subcategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Merchant" ADD CONSTRAINT "Merchant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialOperation" ADD CONSTRAINT "FinancialOperation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialOperation" ADD CONSTRAINT "FinancialOperation_sourceOperationId_fkey" FOREIGN KEY ("sourceOperationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMovement" ADD CONSTRAINT "AccountMovement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMovement" ADD CONSTRAINT "AccountMovement_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMovement" ADD CONSTRAINT "AccountMovement_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "Subcategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseSplit" ADD CONSTRAINT "PurchaseSplit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseSplit" ADD CONSTRAINT "PurchaseSplit_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "PurchaseDetail"("operationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationTag" ADD CONSTRAINT "OperationTag_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationTag" ADD CONSTRAINT "OperationTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "Subcategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_paymentAccountId_fkey" FOREIGN KEY ("paymentAccountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPrice" ADD CONSTRAINT "SubscriptionPrice_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionOccurrence" ADD CONSTRAINT "SubscriptionOccurrence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionOccurrence" ADD CONSTRAINT "SubscriptionOccurrence_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionOccurrence" ADD CONSTRAINT "SubscriptionOccurrence_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_purchaseOperationId_fkey" FOREIGN KEY ("purchaseOperationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_creditAccountId_fkey" FOREIGN KEY ("creditAccountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Installment" ADD CONSTRAINT "Installment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Installment" ADD CONSTRAINT "Installment_planId_fkey" FOREIGN KEY ("planId") REFERENCES "InstallmentPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_creditAccountId_fkey" FOREIGN KEY ("creditAccountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentApplication" ADD CONSTRAINT "PaymentApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentApplication" ADD CONSTRAINT "PaymentApplication_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentApplication" ADD CONSTRAINT "PaymentApplication_installmentId_fkey" FOREIGN KEY ("installmentId") REFERENCES "Installment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_originalOperationId_fkey" FOREIGN KEY ("originalOperationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_refundOperationId_fkey" FOREIGN KEY ("refundOperationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "Subcategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyClose" ADD CONSTRAINT "MonthlyClose_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyCloseOperation" ADD CONSTRAINT "MonthlyCloseOperation_closeId_fkey" FOREIGN KEY ("closeId") REFERENCES "MonthlyClose"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyCloseOperation" ADD CONSTRAINT "MonthlyCloseOperation_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "FinancialOperation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdempotencyRecord" ADD CONSTRAINT "IdempotencyRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemoSeedRun" ADD CONSTRAINT "DemoSeedRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain integrity not expressible in the Prisma schema.
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_antExpenseThresholdMinor_check" CHECK ("antExpenseThresholdMinor" > 0);
ALTER TABLE "CreditCardConfig" ADD CONSTRAINT "CreditCardConfig_statementDay_check" CHECK ("statementDay" BETWEEN 1 AND 31);
ALTER TABLE "CreditCardConfig" ADD CONSTRAINT "CreditCardConfig_paymentDueDay_check" CHECK ("paymentDueDay" BETWEEN 1 AND 31);
ALTER TABLE "CreditCardConfig" ADD CONSTRAINT "CreditCardConfig_creditLimitMinor_check" CHECK ("creditLimitMinor" IS NULL OR "creditLimitMinor" > 0);
ALTER TABLE "FinancialAccount" ADD CONSTRAINT "FinancialAccount_lastFour_check" CHECK ("lastFour" IS NULL OR "lastFour" ~ '^[0-9]{4}$');
ALTER TABLE "FinancialOperation" ADD CONSTRAINT "FinancialOperation_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "PurchaseSplit" ADD CONSTRAINT "PurchaseSplit_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "SubscriptionPrice" ADD CONSTRAINT "SubscriptionPrice_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "SubscriptionOccurrence" ADD CONSTRAINT "SubscriptionOccurrence_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_principalMinor_check" CHECK ("principalMinor" > 0);
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_installmentCount_check" CHECK ("installmentCount" > 0);
ALTER TABLE "Installment" ADD CONSTRAINT "Installment_amounts_check" CHECK ("principalMinor" > 0 AND "paidMinor" >= 0 AND "paidMinor" <= "principalMinor");
ALTER TABLE "Installment" ADD CONSTRAINT "Installment_installmentNo_check" CHECK ("installmentNo" > 0);
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "PaymentApplication" ADD CONSTRAINT "PaymentApplication_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_amountMinor_check" CHECK ("amountMinor" > 0);
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_limitMinor_check" CHECK ("limitMinor" > 0);
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_amounts_check" CHECK ("targetMinor" > 0 AND "contributedMinor" >= 0);
ALTER TABLE "MonthlyClose" ADD CONSTRAINT "MonthlyClose_version_check" CHECK ("version" > 0);

-- Composite ownership constraints prevent cross-user references for core financial rows.
ALTER TABLE "Subcategory" ADD CONSTRAINT "Subcategory_category_owner_fkey" FOREIGN KEY ("categoryId", "userId") REFERENCES "Category"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AccountMovement" ADD CONSTRAINT "AccountMovement_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AccountMovement" ADD CONSTRAINT "AccountMovement_account_owner_fkey" FOREIGN KEY ("accountId", "userId") REFERENCES "FinancialAccount"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_operation_owner_fkey" FOREIGN KEY ("purchaseOperationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InstallmentPlan" ADD CONSTRAINT "InstallmentPlan_account_owner_fkey" FOREIGN KEY ("creditAccountId", "userId") REFERENCES "FinancialAccount"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_account_owner_fkey" FOREIGN KEY ("creditAccountId", "userId") REFERENCES "FinancialAccount"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
