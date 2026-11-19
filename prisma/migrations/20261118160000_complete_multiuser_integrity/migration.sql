-- Make ownership explicit where it was previously inferred through another row.
ALTER TABLE "CreditCardConfig" ADD COLUMN "userId" TEXT;
ALTER TABLE "PurchaseDetail" ADD COLUMN "userId" TEXT;
ALTER TABLE "OperationTag" ADD COLUMN "userId" TEXT;
ALTER TABLE "SubscriptionPrice" ADD COLUMN "userId" TEXT;
ALTER TABLE "MonthlyCloseOperation" ADD COLUMN "userId" TEXT;

UPDATE "CreditCardConfig" AS config
SET "userId" = account."userId"
FROM "FinancialAccount" AS account
WHERE account."id" = config."accountId";

UPDATE "PurchaseDetail" AS detail
SET "userId" = operation."userId"
FROM "FinancialOperation" AS operation
WHERE operation."id" = detail."operationId";

UPDATE "OperationTag" AS operation_tag
SET "userId" = operation."userId"
FROM "FinancialOperation" AS operation
WHERE operation."id" = operation_tag."operationId";

UPDATE "SubscriptionPrice" AS price
SET "userId" = subscription."userId"
FROM "Subscription" AS subscription
WHERE subscription."id" = price."subscriptionId";

UPDATE "MonthlyCloseOperation" AS close_operation
SET "userId" = monthly_close."userId"
FROM "MonthlyClose" AS monthly_close
WHERE monthly_close."id" = close_operation."closeId";

ALTER TABLE "CreditCardConfig" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "PurchaseDetail" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "OperationTag" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "SubscriptionPrice" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "MonthlyCloseOperation" ALTER COLUMN "userId" SET NOT NULL;

CREATE UNIQUE INDEX "PurchaseDetail_operationId_userId_key" ON "PurchaseDetail"("operationId", "userId");
CREATE UNIQUE INDEX "Installment_id_userId_key" ON "Installment"("id", "userId");
CREATE UNIQUE INDEX "MonthlyClose_id_userId_key" ON "MonthlyClose"("id", "userId");
CREATE INDEX "CreditCardConfig_userId_idx" ON "CreditCardConfig"("userId");
CREATE INDEX "OperationTag_userId_idx" ON "OperationTag"("userId");
CREATE INDEX "SubscriptionPrice_userId_subscriptionId_idx" ON "SubscriptionPrice"("userId", "subscriptionId");
CREATE INDEX "MonthlyCloseOperation_userId_operationId_idx" ON "MonthlyCloseOperation"("userId", "operationId");

-- Every private row has a direct owner.
ALTER TABLE "CreditCardConfig" ADD CONSTRAINT "CreditCardConfig_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OperationTag" ADD CONSTRAINT "OperationTag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SubscriptionPrice" ADD CONSTRAINT "SubscriptionPrice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MonthlyCloseOperation" ADD CONSTRAINT "MonthlyCloseOperation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Authors and actors are real users and, in the current personal model, are the owner.
ALTER TABLE "FinancialOperation" ADD CONSTRAINT "FinancialOperation_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MonthlyClose" ADD CONSTRAINT "MonthlyClose_closedByUserId_fkey" FOREIGN KEY ("closedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialOperation" ADD CONSTRAINT "FinancialOperation_creator_is_owner_check" CHECK ("createdByUserId" = "userId");
ALTER TABLE "MonthlyClose" ADD CONSTRAINT "MonthlyClose_actor_is_owner_check" CHECK ("closedByUserId" = "userId");
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actor_is_owner_check" CHECK ("actorUserId" = "userId");

-- Composite foreign keys prevent cross-user financial relationships.
ALTER TABLE "CreditCardConfig" ADD CONSTRAINT "CreditCardConfig_account_owner_fkey" FOREIGN KEY ("accountId", "userId") REFERENCES "FinancialAccount"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialOperation" ADD CONSTRAINT "FinancialOperation_source_owner_fkey" FOREIGN KEY ("sourceOperationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_category_owner_fkey" FOREIGN KEY ("categoryId", "userId") REFERENCES "Category"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_subcategory_owner_fkey" FOREIGN KEY ("subcategoryId", "userId") REFERENCES "Subcategory"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseDetail" ADD CONSTRAINT "PurchaseDetail_merchant_owner_fkey" FOREIGN KEY ("merchantId", "userId") REFERENCES "Merchant"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PurchaseSplit" ADD CONSTRAINT "PurchaseSplit_purchase_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "PurchaseDetail"("operationId", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseSplit" ADD CONSTRAINT "PurchaseSplit_category_owner_fkey" FOREIGN KEY ("categoryId", "userId") REFERENCES "Category"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseSplit" ADD CONSTRAINT "PurchaseSplit_subcategory_owner_fkey" FOREIGN KEY ("subcategoryId", "userId") REFERENCES "Subcategory"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "OperationTag" ADD CONSTRAINT "OperationTag_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OperationTag" ADD CONSTRAINT "OperationTag_tag_owner_fkey" FOREIGN KEY ("tagId", "userId") REFERENCES "Tag"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_merchant_owner_fkey" FOREIGN KEY ("merchantId", "userId") REFERENCES "Merchant"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_category_owner_fkey" FOREIGN KEY ("categoryId", "userId") REFERENCES "Category"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_subcategory_owner_fkey" FOREIGN KEY ("subcategoryId", "userId") REFERENCES "Subcategory"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_paymentAccount_owner_fkey" FOREIGN KEY ("paymentAccountId", "userId") REFERENCES "FinancialAccount"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SubscriptionPrice" ADD CONSTRAINT "SubscriptionPrice_subscription_owner_fkey" FOREIGN KEY ("subscriptionId", "userId") REFERENCES "Subscription"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SubscriptionOccurrence" ADD CONSTRAINT "SubscriptionOccurrence_subscription_owner_fkey" FOREIGN KEY ("subscriptionId", "userId") REFERENCES "Subscription"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SubscriptionOccurrence" ADD CONSTRAINT "SubscriptionOccurrence_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Installment" ADD CONSTRAINT "Installment_plan_owner_fkey" FOREIGN KEY ("planId", "userId") REFERENCES "InstallmentPlan"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentApplication" ADD CONSTRAINT "PaymentApplication_payment_owner_fkey" FOREIGN KEY ("paymentId", "userId") REFERENCES "Payment"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentApplication" ADD CONSTRAINT "PaymentApplication_installment_owner_fkey" FOREIGN KEY ("installmentId", "userId") REFERENCES "Installment"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Refund" ADD CONSTRAINT "Refund_originalOperation_owner_fkey" FOREIGN KEY ("originalOperationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_refundOperation_owner_fkey" FOREIGN KEY ("refundOperationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Budget" ADD CONSTRAINT "Budget_category_owner_fkey" FOREIGN KEY ("categoryId", "userId") REFERENCES "Category"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_subcategory_owner_fkey" FOREIGN KEY ("subcategoryId", "userId") REFERENCES "Subcategory"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MonthlyCloseOperation" ADD CONSTRAINT "MonthlyCloseOperation_close_owner_fkey" FOREIGN KEY ("closeId", "userId") REFERENCES "MonthlyClose"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MonthlyCloseOperation" ADD CONSTRAINT "MonthlyCloseOperation_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_operation_owner_fkey" FOREIGN KEY ("operationId", "userId") REFERENCES "FinancialOperation"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
