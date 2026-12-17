-- FIN-07: Normalize price history to contiguous half-open intervals before enforcing it.
WITH ordered_prices AS (
  SELECT
    "id",
    LEAD("effectiveFrom") OVER (
      PARTITION BY "subscriptionId"
      ORDER BY "effectiveFrom"
    ) AS next_effective_from
  FROM "SubscriptionPrice"
)
UPDATE "SubscriptionPrice" price
SET "effectiveTo" = ordered.next_effective_from
FROM ordered_prices ordered
WHERE price."id" = ordered."id"
  AND ordered.next_effective_from IS NOT NULL;

UPDATE "SubscriptionPrice" price
SET "effectiveTo" = NULL
WHERE NOT EXISTS (
  SELECT 1
  FROM "SubscriptionPrice" later
  WHERE later."subscriptionId" = price."subscriptionId"
    AND later."effectiveFrom" > price."effectiveFrom"
);

ALTER TABLE "SubscriptionPrice"
ADD CONSTRAINT "SubscriptionPrice_valid_interval_check"
CHECK ("effectiveTo" IS NULL OR "effectiveTo" > "effectiveFrom");

CREATE FUNCTION assert_subscription_price_interval_not_overlapping(target_price_id text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  target_record RECORD;
BEGIN
  SELECT "id", "subscriptionId", "effectiveFrom", "effectiveTo"
  INTO target_record
  FROM "SubscriptionPrice"
  WHERE "id" = target_price_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "SubscriptionPrice" other
    WHERE other."subscriptionId" = target_record."subscriptionId"
      AND other."id" <> target_record."id"
      AND (other."effectiveTo" IS NULL OR other."effectiveTo" > target_record."effectiveFrom")
      AND (target_record."effectiveTo" IS NULL OR other."effectiveFrom" < target_record."effectiveTo")
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = '23P01',
      CONSTRAINT = 'SubscriptionPrice_non_overlapping_interval_check',
      MESSAGE = 'SubscriptionPrice intervals for one subscription cannot overlap';
  END IF;
END;
$$;

CREATE FUNCTION check_subscription_price_interval()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM assert_subscription_price_interval_not_overlapping(NEW."id");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "SubscriptionPrice_non_overlapping_interval_trigger"
AFTER INSERT OR UPDATE ON "SubscriptionPrice"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION check_subscription_price_interval();
