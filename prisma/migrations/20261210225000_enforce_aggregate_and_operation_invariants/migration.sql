-- FIN-03 & FIN-05: Deferred transactional invariants for complete economic objects and aggregate reconciliation.
-- Validates movement magnitudes, account types, currencies, required child details, purchase splits,
-- MSI installment schedules, payment applications, and refund capacity at COMMIT time.

-- 1. Upgrade assert_financial_operation_movement_shape to cover all operation types, magnitudes, account types, and required details (FIN-03).
CREATE OR REPLACE FUNCTION assert_financial_operation_movement_shape(target_operation_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  op_record RECORD;
  src_record RECORD;
  pd_financing_mode "FinancingMode";
  has_purchase_detail boolean;
  has_installment_plan boolean;
  movement_count integer;
  distinct_account_count integer;
  invalid_universal_count integer;
  matching_first_count integer;
  matching_second_count integer;
  single_account_id text;
  single_account_type "AccountType";
  credit_leg_account_id text;
  src_movement_count integer;
  unbalanced_reversal_accounts integer;
BEGIN
  IF target_operation_id IS NULL THEN
    RETURN;
  END IF;

  SELECT "id", "userId", "type", "status", "amountMinor", "currency", "sourceOperationId"
  INTO op_record
  FROM "FinancialOperation"
  WHERE "id" = target_operation_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Universal movement checks across all operation statuses: ownership, currency, and account-type compatibility.
  SELECT COUNT(*)
  INTO invalid_universal_count
  FROM "AccountMovement" m
  JOIN "FinancialAccount" fa ON fa."id" = m."accountId"
  WHERE m."operationId" = target_operation_id
    AND (
      m."userId" <> op_record."userId"
      OR fa."userId" <> op_record."userId"
      OR m."currency" <> op_record."currency"
      OR fa."currency" <> op_record."currency"
      OR (m."kind" IN ('CREDIT_CHARGE', 'CREDIT_PAYMENT') AND fa."type" <> 'CREDIT_CARD')
      OR (m."kind" IN ('CASH_IN', 'CASH_OUT', 'TRANSFER_IN', 'TRANSFER_OUT') AND fa."type" = 'CREDIT_CARD')
    );

  IF invalid_universal_count > 0 THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'AccountMovement_account_type_currency_check',
      MESSAGE = 'Account movement violates ownership, currency, or account-type compatibility';
  END IF;

  -- Pending and voided operations are drafts/canceled facts; full shape applies to POSTED and REVERSED facts.
  IF op_record."status" NOT IN ('POSTED', 'REVERSED') THEN
    RETURN;
  END IF;

  SELECT COUNT(*), COUNT(DISTINCT m."accountId")
  INTO movement_count, distinct_account_count
  FROM "AccountMovement" m
  WHERE m."operationId" = target_operation_id;

  IF op_record."type" = 'INCOME' THEN
    SELECT COUNT(*)
    INTO matching_first_count
    FROM "AccountMovement" m
    JOIN "FinancialAccount" fa ON fa."id" = m."accountId"
    WHERE m."operationId" = target_operation_id
      AND m."kind" = 'CASH_IN'
      AND m."amountMinor" = op_record."amountMinor"
      AND fa."type" <> 'CREDIT_CARD';

    IF movement_count <> 1 OR matching_first_count <> 1 THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_income_movements_check',
        MESSAGE = 'A posted income requires exactly one CASH_IN movement matching amountMinor on a non-credit account';
    END IF;

  ELSIF op_record."type" = 'PURCHASE' THEN
    SELECT m."accountId", fa."type", COUNT(*) OVER ()
    INTO single_account_id, single_account_type, matching_first_count
    FROM "AccountMovement" m
    JOIN "FinancialAccount" fa ON fa."id" = m."accountId"
    WHERE m."operationId" = target_operation_id
      AND m."amountMinor" = -op_record."amountMinor"
      AND (
        (m."kind" = 'CREDIT_CHARGE' AND fa."type" = 'CREDIT_CARD')
        OR (m."kind" = 'CASH_OUT' AND fa."type" <> 'CREDIT_CARD')
      )
    LIMIT 1;

    SELECT TRUE, pd."financingMode"
    INTO has_purchase_detail, pd_financing_mode
    FROM "PurchaseDetail" pd
    WHERE pd."operationId" = target_operation_id
      AND pd."userId" = op_record."userId";

    SELECT EXISTS (
      SELECT 1
      FROM "InstallmentPlan" ip
      WHERE ip."purchaseOperationId" = target_operation_id
        AND ip."userId" = op_record."userId"
    )
    INTO has_installment_plan;

    IF movement_count <> 1
      OR COALESCE(matching_first_count, 0) <> 1
      OR NOT COALESCE(has_purchase_detail, FALSE)
      OR (single_account_type = 'CREDIT_CARD' AND pd_financing_mode NOT IN ('CREDIT_SINGLE_PAYMENT', 'MSI'))
      OR (single_account_type <> 'CREDIT_CARD' AND pd_financing_mode IN ('CREDIT_SINGLE_PAYMENT', 'MSI'))
      OR ((pd_financing_mode = 'MSI') <> has_installment_plan)
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_purchase_shape_check',
        MESSAGE = 'A posted purchase requires a matching outgoing/credit movement, PurchaseDetail, and consistent financing mode';
    END IF;

  ELSIF op_record."type" = 'TRANSFER' THEN
    SELECT
      COUNT(*) FILTER (WHERE m."kind" = 'TRANSFER_OUT' AND m."amountMinor" = -op_record."amountMinor" AND fa."type" <> 'CREDIT_CARD'),
      COUNT(*) FILTER (WHERE m."kind" = 'TRANSFER_IN' AND m."amountMinor" = op_record."amountMinor" AND fa."type" <> 'CREDIT_CARD')
    INTO matching_first_count, matching_second_count
    FROM "AccountMovement" m
    JOIN "FinancialAccount" fa ON fa."id" = m."accountId"
    WHERE m."operationId" = target_operation_id;

    IF movement_count <> 2
      OR distinct_account_count <> 2
      OR matching_first_count <> 1
      OR matching_second_count <> 1
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_transfer_movements_check',
        MESSAGE = 'A posted transfer requires balanced TRANSFER_OUT and TRANSFER_IN movements matching amountMinor on distinct non-credit accounts';
    END IF;

  ELSIF op_record."type" = 'CARD_PAYMENT' THEN
    SELECT
      COUNT(*) FILTER (WHERE m."kind" = 'CASH_OUT' AND m."amountMinor" = -op_record."amountMinor" AND fa."type" <> 'CREDIT_CARD'),
      COUNT(*) FILTER (WHERE m."kind" = 'CREDIT_PAYMENT' AND m."amountMinor" = op_record."amountMinor" AND fa."type" = 'CREDIT_CARD'),
      MAX(m."accountId") FILTER (WHERE m."kind" = 'CREDIT_PAYMENT' AND fa."type" = 'CREDIT_CARD')
    INTO matching_first_count, matching_second_count, credit_leg_account_id
    FROM "AccountMovement" m
    JOIN "FinancialAccount" fa ON fa."id" = m."accountId"
    WHERE m."operationId" = target_operation_id;

    IF movement_count <> 2
      OR distinct_account_count <> 2
      OR matching_first_count <> 1
      OR matching_second_count <> 1
      OR NOT EXISTS (
        SELECT 1
        FROM "Payment" p
        WHERE p."operationId" = target_operation_id
          AND p."userId" = op_record."userId"
          AND p."amountMinor" = op_record."amountMinor"
          AND p."creditAccountId" = credit_leg_account_id
      )
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_card_payment_movements_check',
        MESSAGE = 'A posted card payment requires balanced CASH_OUT and CREDIT_PAYMENT movements matching amountMinor and a reconciled Payment row';
    END IF;

  ELSIF op_record."type" = 'REFUND' THEN
    SELECT m."accountId", COUNT(*) OVER ()
    INTO single_account_id, matching_first_count
    FROM "AccountMovement" m
    WHERE m."operationId" = target_operation_id
      AND m."kind" = 'REFUND'
      AND m."amountMinor" = op_record."amountMinor"
    LIMIT 1;

    IF movement_count <> 1
      OR COALESCE(matching_first_count, 0) <> 1
      OR NOT EXISTS (
        SELECT 1
        FROM "Refund" r
        JOIN "FinancialOperation" orig ON orig."id" = r."originalOperationId"
        JOIN "AccountMovement" om ON om."operationId" = orig."id"
        WHERE r."refundOperationId" = target_operation_id
          AND r."userId" = op_record."userId"
          AND r."amountMinor" = op_record."amountMinor"
          AND op_record."sourceOperationId" = r."originalOperationId"
          AND orig."type" = 'PURCHASE'
          AND om."accountId" = single_account_id
      )
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_refund_shape_check',
        MESSAGE = 'A posted refund requires one REFUND movement matching amountMinor on the original purchase account and a linked Refund row';
    END IF;

  ELSIF op_record."type" = 'REVERSAL' THEN
    IF op_record."status" <> 'POSTED' OR op_record."sourceOperationId" IS NULL THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_reversal_shape_check',
        MESSAGE = 'A reversal must remain POSTED and reference a sourceOperationId';
    END IF;

    SELECT "id", "userId", "type", "status", "amountMinor"
    INTO src_record
    FROM "FinancialOperation"
    WHERE "id" = op_record."sourceOperationId";

    IF NOT FOUND
      OR src_record."userId" <> op_record."userId"
      OR src_record."type" = 'REVERSAL'
      OR src_record."status" <> 'REVERSED'
      OR src_record."amountMinor" <> op_record."amountMinor"
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_reversal_shape_check',
        MESSAGE = 'A reversal must mirror a REVERSED source operation of the same owner and amountMinor';
    END IF;

    SELECT COUNT(*)
    INTO src_movement_count
    FROM "AccountMovement"
    WHERE "operationId" = src_record."id";

    SELECT COUNT(*)
    INTO unbalanced_reversal_accounts
    FROM (
      SELECT "accountId"
      FROM "AccountMovement"
      WHERE "operationId" IN (target_operation_id, src_record."id")
      GROUP BY "accountId"
      HAVING SUM("amountMinor") <> 0
    ) per_account;

    IF movement_count < 1
      OR movement_count <> src_movement_count
      OR unbalanced_reversal_accounts > 0
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_reversal_shape_check',
        MESSAGE = 'Reversal movements must exactly neutralize the reversed source operation per account';
    END IF;

  ELSE
    IF movement_count < 1 THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_nonempty_movements_check',
        MESSAGE = 'A posted financial operation must contain at least one account movement';
    END IF;
  END IF;
END;
$$;

-- Trigger helper when PurchaseDetail mutates directly.
CREATE OR REPLACE FUNCTION check_operation_shape_from_purchase_detail()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_financial_operation_movement_shape(OLD."operationId");
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD."operationId" <> NEW."operationId" THEN
    PERFORM assert_financial_operation_movement_shape(OLD."operationId");
  END IF;

  PERFORM assert_financial_operation_movement_shape(NEW."operationId");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "PurchaseDetail_operation_shape_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "PurchaseDetail"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_operation_shape_from_purchase_detail();


-- 2. FIN-05A: PurchaseSplit aggregate reconciliation against FinancialOperation.amountMinor.
CREATE OR REPLACE FUNCTION assert_purchase_splits_reconciled(target_operation_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  op_type "OperationType";
  op_amount bigint;
  split_count integer;
  split_sum numeric;
BEGIN
  IF target_operation_id IS NULL THEN
    RETURN;
  END IF;

  SELECT "type", "amountMinor"
  INTO op_type, op_amount
  FROM "FinancialOperation"
  WHERE "id" = target_operation_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT COUNT(*), COALESCE(SUM("amountMinor"), 0)
  INTO split_count, split_sum
  FROM "PurchaseSplit"
  WHERE "operationId" = target_operation_id;

  IF split_count = 0 THEN
    RETURN;
  END IF;

  IF op_type <> 'PURCHASE' OR split_count < 2 OR split_sum <> op_amount THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'PurchaseSplit_total_reconciliation_check',
      MESSAGE = 'PurchaseSplit rows must belong to a PURCHASE, contain at least 2 items, and sum exactly to FinancialOperation.amountMinor';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION check_purchase_splits_from_split()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_purchase_splits_reconciled(OLD."operationId");
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD."operationId" <> NEW."operationId" THEN
    PERFORM assert_purchase_splits_reconciled(OLD."operationId");
  END IF;

  PERFORM assert_purchase_splits_reconciled(NEW."operationId");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "PurchaseSplit_reconciliation_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "PurchaseSplit"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_purchase_splits_from_split();


-- 3. FIN-05B: InstallmentPlan & Installment schedule reconciliation.
CREATE OR REPLACE FUNCTION assert_installment_plan_reconciled(target_plan_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  plan_record RECORD;
  inst_count integer;
  distinct_no integer;
  min_no integer;
  max_no integer;
  inst_sum numeric;
BEGIN
  IF target_plan_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    ip."id",
    ip."userId",
    ip."purchaseOperationId",
    ip."creditAccountId",
    ip."principalMinor",
    ip."installmentCount",
    op."type" AS op_type,
    op."amountMinor" AS op_amount
  INTO plan_record
  FROM "InstallmentPlan" ip
  JOIN "FinancialOperation" op ON op."id" = ip."purchaseOperationId"
  WHERE ip."id" = target_plan_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT
    COUNT(*),
    COUNT(DISTINCT "installmentNo"),
    COALESCE(MIN("installmentNo"), 0),
    COALESCE(MAX("installmentNo"), 0),
    COALESCE(SUM("principalMinor"), 0)
  INTO inst_count, distinct_no, min_no, max_no, inst_sum
  FROM "Installment"
  WHERE "planId" = target_plan_id;

  IF plan_record.op_type <> 'PURCHASE'
    OR plan_record.op_amount <> plan_record."principalMinor"
    OR inst_count <> plan_record."installmentCount"
    OR distinct_no <> plan_record."installmentCount"
    OR min_no <> 1
    OR max_no <> plan_record."installmentCount"
    OR inst_sum <> plan_record."principalMinor"
    OR NOT EXISTS (
      SELECT 1
      FROM "AccountMovement" m
      JOIN "FinancialAccount" fa ON fa."id" = m."accountId"
      WHERE m."operationId" = plan_record."purchaseOperationId"
        AND m."accountId" = plan_record."creditAccountId"
        AND m."kind" = 'CREDIT_CHARGE'
        AND fa."type" = 'CREDIT_CARD'
    )
  THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'InstallmentPlan_schedule_reconciliation_check',
      MESSAGE = 'InstallmentPlan must match purchase principal, credit card charge, installment count (1..N), and exact sum of installment principals';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION check_plan_from_installment_plan()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_financial_operation_movement_shape(OLD."purchaseOperationId");
    RETURN OLD;
  END IF;

  PERFORM assert_installment_plan_reconciled(NEW."id");
  PERFORM assert_financial_operation_movement_shape(NEW."purchaseOperationId");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "InstallmentPlan_reconciliation_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "InstallmentPlan"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_plan_from_installment_plan();


-- 4. FIN-05C: Payment, Installment, and PaymentApplication bounds & reconciliation.
CREATE OR REPLACE FUNCTION assert_payment_reconciled(target_payment_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  pay_record RECORD;
  applied_count integer;
  applied_sum numeric;
  mismatched_card_count integer;
BEGIN
  IF target_payment_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    p."id",
    p."userId",
    p."operationId",
    p."creditAccountId",
    p."amountMinor",
    p."status",
    op."type" AS op_type,
    op."status" AS op_status,
    op."amountMinor" AS op_amount
  INTO pay_record
  FROM "Payment" p
  JOIN "FinancialOperation" op ON op."id" = p."operationId"
  WHERE p."id" = target_payment_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF pay_record.op_type <> 'CARD_PAYMENT' OR pay_record."amountMinor" <> pay_record.op_amount THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'Payment_operation_reconciliation_check',
      MESSAGE = 'Payment must belong to a CARD_PAYMENT operation with identical amountMinor';
  END IF;

  IF pay_record.op_status IN ('REVERSED', 'VOIDED') AND pay_record."status" <> 'VOIDED' THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'Payment_voided_on_reversal_check',
      MESSAGE = 'Payment of a reversed or voided operation must have status VOIDED';
  END IF;

  SELECT
    COUNT(*),
    COALESCE(SUM(pa."amountMinor"), 0),
    COUNT(*) FILTER (WHERE ip."creditAccountId" <> pay_record."creditAccountId")
  INTO applied_count, applied_sum, mismatched_card_count
  FROM "PaymentApplication" pa
  JOIN "Installment" inst ON inst."id" = pa."installmentId"
  JOIN "InstallmentPlan" ip ON ip."id" = inst."planId"
  WHERE pa."paymentId" = target_payment_id;

  IF pay_record."status" = 'VOIDED' AND applied_count > 0 THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'PaymentApplication_voided_payment_check',
      MESSAGE = 'A VOIDED payment cannot retain active PaymentApplication rows';
  END IF;

  IF applied_sum > pay_record."amountMinor" OR mismatched_card_count > 0 THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'PaymentApplication_payment_bounds_check',
      MESSAGE = 'PaymentApplication sum cannot exceed Payment.amountMinor and must target the same credit card account';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION assert_installment_reconciled(target_installment_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  inst_record RECORD;
  applied_sum numeric;
BEGIN
  IF target_installment_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    inst."id",
    inst."principalMinor",
    inst."paidMinor",
    inst."status",
    op."status" AS purchase_status
  INTO inst_record
  FROM "Installment" inst
  JOIN "InstallmentPlan" ip ON ip."id" = inst."planId"
  JOIN "FinancialOperation" op ON op."id" = ip."purchaseOperationId"
  WHERE inst."id" = target_installment_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(pa."amountMinor"), 0)
  INTO applied_sum
  FROM "PaymentApplication" pa
  WHERE pa."installmentId" = target_installment_id;

  IF inst_record."paidMinor" <> applied_sum
    OR applied_sum > inst_record."principalMinor"
    OR (inst_record.purchase_status IN ('REVERSED', 'VOIDED') AND (inst_record."status" <> 'CANCELED' OR inst_record."paidMinor" <> 0))
    OR NOT (
      (inst_record."status" = 'CANCELED' AND inst_record."paidMinor" = 0)
      OR (inst_record."status" = 'SCHEDULED' AND inst_record."paidMinor" = 0)
      OR (inst_record."status" = 'PARTIALLY_PAID' AND inst_record."paidMinor" > 0 AND inst_record."paidMinor" < inst_record."principalMinor")
      OR (inst_record."status" = 'PAID' AND inst_record."paidMinor" = inst_record."principalMinor")
      OR (inst_record."status" = 'OVERDUE' AND inst_record."paidMinor" >= 0 AND inst_record."paidMinor" < inst_record."principalMinor")
    )
  THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'Installment_application_reconciliation_check',
      MESSAGE = 'Installment.paidMinor and status must reconcile exactly with active PaymentApplication rows and parent purchase status';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION check_from_installment()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_installment_plan_reconciled(OLD."planId");
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD."planId" <> NEW."planId" THEN
    PERFORM assert_installment_plan_reconciled(OLD."planId");
  END IF;

  PERFORM assert_installment_plan_reconciled(NEW."planId");
  PERFORM assert_installment_reconciled(NEW."id");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "Installment_reconciliation_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "Installment"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_from_installment();

CREATE OR REPLACE FUNCTION check_from_payment()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_financial_operation_movement_shape(OLD."operationId");
    RETURN OLD;
  END IF;

  PERFORM assert_payment_reconciled(NEW."id");
  PERFORM assert_financial_operation_movement_shape(NEW."operationId");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "Payment_reconciliation_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "Payment"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_from_payment();

CREATE OR REPLACE FUNCTION check_from_payment_application()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_payment_reconciled(OLD."paymentId");
    PERFORM assert_installment_reconciled(OLD."installmentId");
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD."paymentId" <> NEW."paymentId" THEN
      PERFORM assert_payment_reconciled(OLD."paymentId");
    END IF;
    IF OLD."installmentId" <> NEW."installmentId" THEN
      PERFORM assert_installment_reconciled(OLD."installmentId");
    END IF;
  END IF;

  PERFORM assert_payment_reconciled(NEW."paymentId");
  PERFORM assert_installment_reconciled(NEW."installmentId");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "PaymentApplication_reconciliation_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "PaymentApplication"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_from_payment_application();


-- 5. FIN-05D & FIN-06: Refund capacity reconciliation against original PURCHASE (counting only POSTED refunds).
CREATE OR REPLACE FUNCTION assert_refund_capacity_reconciled(target_original_operation_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  orig_record RECORD;
  refund_count integer;
  posted_refund_sum numeric;
  invalid_link_count integer;
BEGIN
  IF target_original_operation_id IS NULL THEN
    RETURN;
  END IF;

  SELECT "id", "type", "status", "amountMinor"
  INTO orig_record
  FROM "FinancialOperation"
  WHERE "id" = target_original_operation_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT
    COUNT(*),
    COALESCE(SUM(r."amountMinor") FILTER (WHERE rop."status" = 'POSTED'), 0),
    COUNT(*) FILTER (
      WHERE rop."type" <> 'REFUND'
        OR rop."amountMinor" <> r."amountMinor"
        OR rop."sourceOperationId" IS DISTINCT FROM r."originalOperationId"
    )
  INTO refund_count, posted_refund_sum, invalid_link_count
  FROM "Refund" r
  JOIN "FinancialOperation" rop ON rop."id" = r."refundOperationId"
  WHERE r."originalOperationId" = target_original_operation_id;

  IF refund_count = 0 THEN
    RETURN;
  END IF;

  IF orig_record."type" <> 'PURCHASE'
    OR orig_record."status" NOT IN ('POSTED', 'REVERSED')
    OR invalid_link_count > 0
    OR posted_refund_sum > orig_record."amountMinor"
  THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'Refund_capacity_reconciliation_check',
      MESSAGE = 'Active POSTED refunds must reference a PURCHASE and their sum cannot exceed the original purchase amountMinor';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION check_from_refund()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM assert_refund_capacity_reconciled(OLD."originalOperationId");
    PERFORM assert_financial_operation_movement_shape(OLD."refundOperationId");
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD."originalOperationId" <> NEW."originalOperationId" THEN
      PERFORM assert_refund_capacity_reconciled(OLD."originalOperationId");
    END IF;
    IF OLD."refundOperationId" <> NEW."refundOperationId" THEN
      PERFORM assert_financial_operation_movement_shape(OLD."refundOperationId");
    END IF;
  END IF;

  PERFORM assert_refund_capacity_reconciled(NEW."originalOperationId");
  PERFORM assert_financial_operation_movement_shape(NEW."refundOperationId");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "Refund_reconciliation_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "Refund"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_from_refund();


-- 6. Cross-entity re-validation when FinancialOperation status, amountMinor, type, or sourceOperationId changes.
CREATE OR REPLACE FUNCTION check_aggregates_from_operation_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  linked_plan_id text;
  linked_payment_id text;
  linked_original_id text;
  inst_row RECORD;
BEGIN
  PERFORM assert_purchase_splits_reconciled(NEW."id");
  PERFORM assert_refund_capacity_reconciled(NEW."id");

  SELECT "id" INTO linked_plan_id
  FROM "InstallmentPlan"
  WHERE "purchaseOperationId" = NEW."id";

  IF linked_plan_id IS NOT NULL THEN
    PERFORM assert_installment_plan_reconciled(linked_plan_id);
    FOR inst_row IN SELECT "id" FROM "Installment" WHERE "planId" = linked_plan_id LOOP
      PERFORM assert_installment_reconciled(inst_row."id");
    END LOOP;
  END IF;

  SELECT "id" INTO linked_payment_id
  FROM "Payment"
  WHERE "operationId" = NEW."id";

  IF linked_payment_id IS NOT NULL THEN
    PERFORM assert_payment_reconciled(linked_payment_id);
  END IF;

  SELECT "originalOperationId" INTO linked_original_id
  FROM "Refund"
  WHERE "refundOperationId" = NEW."id";

  IF linked_original_id IS NOT NULL THEN
    PERFORM assert_refund_capacity_reconciled(linked_original_id);
  END IF;

  -- If this operation was reversed, also re-verify any REVERSAL pointing to it.
  FOR inst_row IN SELECT "id" FROM "FinancialOperation" WHERE "sourceOperationId" = NEW."id" AND "type" = 'REVERSAL' LOOP
    PERFORM assert_financial_operation_movement_shape(inst_row."id");
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "FinancialOperation_aggregate_reconciliation_trigger"
AFTER UPDATE OF "status", "amountMinor", "type", "sourceOperationId" ON "FinancialOperation"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_aggregates_from_operation_update();
