-- Account movements are signed facts. Adjustments and opening balances may use either sign,
-- but every movement must have a non-zero financial effect.
ALTER TABLE "AccountMovement"
ADD CONSTRAINT "AccountMovement_kind_sign_check"
CHECK (
  "amountMinor" <> 0
  AND (
    ("kind" IN ('CASH_IN', 'TRANSFER_IN', 'CREDIT_PAYMENT', 'REFUND') AND "amountMinor" > 0)
    OR ("kind" IN ('CASH_OUT', 'TRANSFER_OUT', 'CREDIT_CHARGE') AND "amountMinor" < 0)
    OR "kind" IN ('ADJUSTMENT', 'OPENING_BALANCE')
  )
);

-- Prisma cannot express that a credit-card configuration belongs only to a credit account.
CREATE FUNCTION enforce_credit_card_config_account_type()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM "FinancialAccount"
    WHERE "id" = NEW."accountId"
      AND "userId" = NEW."userId"
      AND "type" = 'CREDIT_CARD'
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      CONSTRAINT = 'CreditCardConfig_account_type_check',
      MESSAGE = 'CreditCardConfig requires a CREDIT_CARD account';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "CreditCardConfig_account_type_trigger"
BEFORE INSERT OR UPDATE OF "accountId", "userId" ON "CreditCardConfig"
FOR EACH ROW
EXECUTE FUNCTION enforce_credit_card_config_account_type();

-- Validate multi-movement operation shapes at commit, after nested Prisma writes finish.
CREATE FUNCTION assert_financial_operation_movement_shape(target_operation_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  operation_type "OperationType";
  operation_status "OperationStatus";
  movement_count integer;
  distinct_account_count integer;
  movement_total numeric;
  outgoing_count integer;
  incoming_count integer;
BEGIN
  SELECT "type", "status"
  INTO operation_type, operation_status
  FROM "FinancialOperation"
  WHERE "id" = target_operation_id;

  IF NOT FOUND OR operation_status <> 'POSTED' THEN
    RETURN;
  END IF;

  IF operation_type = 'TRANSFER' THEN
    SELECT
      COUNT(*),
      COUNT(DISTINCT "accountId"),
      COALESCE(SUM("amountMinor"), 0),
      COUNT(*) FILTER (WHERE "kind" = 'TRANSFER_OUT'),
      COUNT(*) FILTER (WHERE "kind" = 'TRANSFER_IN')
    INTO movement_count, distinct_account_count, movement_total, outgoing_count, incoming_count
    FROM "AccountMovement"
    WHERE "operationId" = target_operation_id;

    IF movement_count <> 2
      OR distinct_account_count <> 2
      OR movement_total <> 0
      OR outgoing_count <> 1
      OR incoming_count <> 1
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_transfer_movements_check',
        MESSAGE = 'A posted transfer requires one balanced outgoing and incoming movement';
    END IF;
  ELSIF operation_type = 'CARD_PAYMENT' THEN
    SELECT
      COUNT(*),
      COUNT(DISTINCT "accountId"),
      COALESCE(SUM("amountMinor"), 0),
      COUNT(*) FILTER (WHERE "kind" = 'CASH_OUT'),
      COUNT(*) FILTER (WHERE "kind" = 'CREDIT_PAYMENT')
    INTO movement_count, distinct_account_count, movement_total, outgoing_count, incoming_count
    FROM "AccountMovement"
    WHERE "operationId" = target_operation_id;

    IF movement_count <> 2
      OR distinct_account_count <> 2
      OR movement_total <> 0
      OR outgoing_count <> 1
      OR incoming_count <> 1
    THEN
      RAISE EXCEPTION USING
        ERRCODE = '23514',
        CONSTRAINT = 'FinancialOperation_card_payment_movements_check',
        MESSAGE = 'A posted card payment requires balanced cash-out and credit-payment movements';
    END IF;
  END IF;
END;
$$;

CREATE FUNCTION check_operation_shape_from_movement()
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

CREATE FUNCTION check_operation_shape_from_operation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM assert_financial_operation_movement_shape(NEW."id");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "AccountMovement_operation_shape_trigger"
AFTER INSERT OR UPDATE OR DELETE ON "AccountMovement"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_operation_shape_from_movement();

CREATE CONSTRAINT TRIGGER "FinancialOperation_movement_shape_trigger"
AFTER INSERT OR UPDATE ON "FinancialOperation"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_operation_shape_from_operation();
