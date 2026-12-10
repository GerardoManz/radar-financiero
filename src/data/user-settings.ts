import "server-only";

import { createHash } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import { product } from "@/config/product";
import { recordAudit } from "@/data/audit-events";
import {
  completeIdempotency,
  recoverCompletedIdempotency,
  reserveIdempotency,
  withSerializableRetry,
} from "@/data/idempotency";
import { db } from "@/lib/db";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn, minorToDecimalString, minorToJson } from "@/lib/money";
import {
  ALLOWED_MX_TIMEZONES,
  buildUserSettingsUpdate,
  type AllowedMxTimezone,
  type UserSettingsUpdateInput,
} from "@/lib/user-settings";

export type UserSettingsDto = {
  userId: string;
  ownerScope: string;
  name: string;
  email: string;
  timezone: string;
  antExpenseThresholdMinor: string;
  antExpenseThresholdDecimal: string;
  antExpenseThresholdFormatted: string;
  activeSessionsCount: number;
};

export function deriveOfflineOwnerScope(userId: string): string {
  return createHash("sha256").update(`radar-owner:${userId}`).digest("hex").slice(0, 16);
}

export async function getUserTimezone(userId: string): Promise<AllowedMxTimezone> {
  const settings = await db.userSettings.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const match = ALLOWED_MX_TIMEZONES.find((zone) => zone.value === settings?.timezone);
  return match?.value ?? (product.timezone as AllowedMxTimezone);
}

export async function getUserSettingsDto(userId: string): Promise<UserSettingsDto> {
  const [user, settings, activeSessionsCount] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    }),
    db.userSettings.findUnique({
      where: { userId },
      select: { timezone: true, antExpenseThresholdMinor: true },
    }),
    db.session.count({
      where: { userId, expiresAt: { gt: new Date() } },
    }),
  ]);

  const thresholdMinor = settings?.antExpenseThresholdMinor ?? 15000n;

  return {
    userId: user.id,
    ownerScope: deriveOfflineOwnerScope(user.id),
    name: user.name,
    email: user.email,
    timezone: settings?.timezone ?? "America/Mexico_City",
    antExpenseThresholdMinor: minorToJson(thresholdMinor),
    antExpenseThresholdDecimal: minorToDecimalString(thresholdMinor),
    antExpenseThresholdFormatted: formatMxn(thresholdMinor),
    activeSessionsCount,
  };
}

export async function updateUserSettings(
  userId: string,
  requestId: string,
  input: UserSettingsUpdateInput,
): Promise<string> {
  const built = buildUserSettingsUpdate(input);
  const scope = "user-settings:update";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({
    name: built.name,
    timezone: built.timezone,
    antExpenseThresholdMinor: built.antExpenseThresholdMinor,
  });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return userId;

      await tx.user.update({
        where: { id: userId },
        data: { name: built.name },
      });

      await tx.userSettings.upsert({
        where: { userId },
        create: {
          userId,
          timezone: built.timezone,
          antExpenseThresholdMinor: built.antExpenseThresholdMinor,
        },
        update: {
          timezone: built.timezone,
          antExpenseThresholdMinor: built.antExpenseThresholdMinor,
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "UserSettings",
        entityId: userId,
        action: "UPDATE",
        after: { timezone: built.timezone, updatedThreshold: true },
      });

      await completeIdempotency(tx, idempotencyKey, { userId });
      return userId;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return userId;
  }
}

export async function revokeOtherUserSessions(userId: string, currentSessionId?: string): Promise<number> {
  const result = await db.session.deleteMany({
    where: {
      userId,
      ...(currentSessionId ? { id: { not: currentSessionId } } : {}),
    },
  });
  return result.count;
}
