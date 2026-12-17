-- AlterEnum: Add everyday Mexican billing frequencies (Semanal, Quincenal, Bimestral, Trimestral, Semestral)
ALTER TYPE "SubscriptionFrequency" ADD VALUE IF NOT EXISTS 'WEEKLY';
ALTER TYPE "SubscriptionFrequency" ADD VALUE IF NOT EXISTS 'BIWEEKLY';
ALTER TYPE "SubscriptionFrequency" ADD VALUE IF NOT EXISTS 'BIMONTHLY';
ALTER TYPE "SubscriptionFrequency" ADD VALUE IF NOT EXISTS 'QUARTERLY';
ALTER TYPE "SubscriptionFrequency" ADD VALUE IF NOT EXISTS 'SEMIANNUAL';
