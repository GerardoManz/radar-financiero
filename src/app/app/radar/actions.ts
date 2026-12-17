"use server";

import "server-only";

import { Temporal } from "@js-temporal/polyfill";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireCurrentUser } from "@/data/session";
import {
  createUserSubscription,
  recordUserSubscriptionPayment,
  transitionUserSubscriptionStatus,
  updateUserSubscriptionPrice,
} from "@/data/subscriptions";
import { getUserTimezone } from "@/data/user-settings";
import { FinancialAccountAccessError } from "@/lib/financial-account";
import { FinancialOperationRuleError } from "@/lib/financial-operation";
import {
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_PILLARS,
  SUBSCRIPTION_STATUSES,
  SubscriptionRuleError,
} from "@/lib/subscription";

export type SubscriptionFormState = {
  message: string;
  errors?: Record<string, string[]>;
};

const createSchema = z.object({
  requestId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  pillar: z.enum(SUBSCRIPTION_PILLARS),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  frequency: z.enum(SUBSCRIPTION_FREQUENCIES),
  nextChargeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentAccountId: z.string().min(1).max(100),
});

export async function createSubscriptionAction(
  _prev: SubscriptionFormState,
  formData: FormData,
): Promise<SubscriptionFormState> {
  const user = await requireCurrentUser();
  const parsed = createSchema.safeParse({
    requestId: formData.get("requestId"),
    name: formData.get("name"),
    pillar: formData.get("pillar"),
    amount: formData.get("amount"),
    frequency: formData.get("frequency"),
    nextChargeDate: formData.get("nextChargeDate"),
    paymentAccountId: formData.get("paymentAccountId"),
  });

  if (!parsed.success) {
    return { message: "Revisa los campos de la suscripción.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createUserSubscription(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof SubscriptionRuleError) return { message: error.message };
    if (error instanceof FinancialAccountAccessError) return { message: error.message };
    return { message: "No fue posible registrar la suscripción. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
  redirect("/app/accounts?view=bills&subCreated=1");
}

const statusSchema = z.object({
  requestId: z.string().uuid(),
  subscriptionId: z.string().min(1).max(100),
  nextStatus: z.enum(SUBSCRIPTION_STATUSES),
});

export async function updateSubscriptionStatusAction(
  _prev: SubscriptionFormState,
  formData: FormData,
): Promise<SubscriptionFormState> {
  const user = await requireCurrentUser();
  const parsed = statusSchema.safeParse({
    requestId: formData.get("requestId"),
    subscriptionId: formData.get("subscriptionId"),
    nextStatus: formData.get("nextStatus"),
  });

  if (!parsed.success) {
    return { message: "Solicitud de cambio de estado inválida." };
  }

  try {
    await transitionUserSubscriptionStatus(
      user.id,
      parsed.data.requestId,
      parsed.data.subscriptionId,
      parsed.data.nextStatus,
    );
  } catch (error) {
    if (error instanceof SubscriptionRuleError) return { message: error.message };
    return { message: "No fue posible actualizar el estado de la suscripción." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
  redirect("/app/accounts?view=bills&subUpdated=1");
}

const priceSchema = z.object({
  requestId: z.string().uuid(),
  subscriptionId: z.string().min(1).max(100),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function updateSubscriptionPriceAction(
  _prev: SubscriptionFormState,
  formData: FormData,
): Promise<SubscriptionFormState> {
  const user = await requireCurrentUser();
  const parsed = priceSchema.safeParse({
    requestId: formData.get("requestId"),
    subscriptionId: formData.get("subscriptionId"),
    amount: formData.get("amount"),
    effectiveDate: formData.get("effectiveDate"),
  });

  if (!parsed.success) {
    return { message: "Ingresa un precio decimal válido." };
  }

  try {
    await updateUserSubscriptionPrice(
      user.id,
      parsed.data.requestId,
      parsed.data.subscriptionId,
      parsed.data.amount,
      parsed.data.effectiveDate,
    );
  } catch (error) {
    if (error instanceof SubscriptionRuleError) return { message: error.message };
    return { message: "No fue posible actualizar el precio." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
  redirect("/app/accounts?view=bills&priceUpdated=1");
}

const paySchema = z.object({
  requestId: z.string().uuid(),
  subscriptionId: z.string().min(1).max(100),
});

export async function recordSubscriptionPaymentAction(
  _prev: SubscriptionFormState,
  formData: FormData,
): Promise<SubscriptionFormState> {
  const user = await requireCurrentUser();
  const parsed = paySchema.safeParse({
    requestId: formData.get("requestId"),
    subscriptionId: formData.get("subscriptionId"),
  });

  if (!parsed.success) {
    return { message: "Solicitud de pago inválida." };
  }

  const userTimezone = await getUserTimezone(user.id);
  const today = Temporal.Now.plainDateISO(userTimezone).toString();

  try {
    await recordUserSubscriptionPayment(
      user.id,
      parsed.data.requestId,
      parsed.data.subscriptionId,
      today,
    );
  } catch (error) {
    if (error instanceof SubscriptionRuleError) return { message: error.message };
    if (error instanceof FinancialAccountAccessError) return { message: error.message };
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible registrar el pago del servicio." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  revalidatePath("/app/operations");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
  redirect("/app/accounts?view=bills&subPaid=1");
}
