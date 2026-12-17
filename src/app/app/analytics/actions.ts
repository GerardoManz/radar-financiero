"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createUserMonthlyClose } from "@/data/monthly-closes";
import {
  contributeToUserGoal,
  createUserBudget,
  createUserGoal,
} from "@/data/planning";
import { requireCurrentUser } from "@/data/session";
import { MonthlyCloseRuleError } from "@/lib/monthly-close";
import { PlanningRuleError } from "@/lib/planning";

export type PlanningFormState = {
  message: string;
  errors?: Record<string, string[]>;
};

const goalSchema = z.object({
  requestId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  targetAmount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  initialContribution: z.string().trim().optional(),
  targetDate: z.string().trim().optional(),
});

export async function createGoalAction(
  _prev: PlanningFormState,
  formData: FormData,
): Promise<PlanningFormState> {
  const user = await requireCurrentUser();
  const parsed = goalSchema.safeParse({
    requestId: formData.get("requestId"),
    name: formData.get("name"),
    targetAmount: formData.get("targetAmount"),
    initialContribution: formData.get("initialContribution") || undefined,
    targetDate: formData.get("targetDate") || undefined,
  });

  if (!parsed.success) {
    return { message: "Revisa los datos de tu meta.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createUserGoal(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof PlanningRuleError) return { message: error.message };
    return { message: "No fue posible guardar la meta." };
  }

  revalidatePath("/app");
  revalidatePath("/app/analytics");
  redirect("/app/analytics?view=goals&goalCreated=1");
}

const contributeSchema = z.object({
  requestId: z.string().uuid(),
  goalId: z.string().min(1).max(100),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
});

export async function contributeGoalAction(
  _prev: PlanningFormState,
  formData: FormData,
): Promise<PlanningFormState> {
  const user = await requireCurrentUser();
  const parsed = contributeSchema.safeParse({
    requestId: formData.get("requestId"),
    goalId: formData.get("goalId"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { message: "Ingresa un importe positivo válido." };
  }

  try {
    await contributeToUserGoal(user.id, parsed.data.requestId, parsed.data.goalId, parsed.data.amount);
  } catch (error) {
    if (error instanceof PlanningRuleError) return { message: error.message };
    return { message: "No fue posible abonar a la meta." };
  }

  revalidatePath("/app");
  revalidatePath("/app/analytics");
  redirect("/app/analytics?view=goals&goalUpdated=1");
}

const budgetSchema = z.object({
  requestId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  limitAmount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  categorySlug: z.string().trim().max(60).optional(),
});

export async function createBudgetAction(
  _prev: PlanningFormState,
  formData: FormData,
): Promise<PlanningFormState> {
  const user = await requireCurrentUser();
  const rawCategorySlug = formData.get("categorySlug");
  const parsed = budgetSchema.safeParse({
    requestId: formData.get("requestId"),
    name: formData.get("name"),
    limitAmount: formData.get("limitAmount"),
    startsOn: formData.get("startsOn"),
    categorySlug: typeof rawCategorySlug === "string" ? rawCategorySlug : undefined,
  });

  if (!parsed.success) {
    return { message: "Revisa los datos del presupuesto.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createUserBudget(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof PlanningRuleError) return { message: error.message };
    return { message: "No fue posible guardar el presupuesto." };
  }

  revalidatePath("/app");
  revalidatePath("/app/analytics");
  redirect("/app/analytics?view=goals&budgetCreated=1");
}

const closeSchema = z.object({
  requestId: z.string().uuid(),
  periodKey: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

export async function createMonthlyCloseAction(
  _prev: PlanningFormState,
  formData: FormData,
): Promise<PlanningFormState> {
  const user = await requireCurrentUser();
  const parsed = closeSchema.safeParse({
    requestId: formData.get("requestId"),
    periodKey: formData.get("periodKey"),
  });

  if (!parsed.success) {
    return { message: "Selecciona un periodo válido (AAAA-MM)." };
  }

  try {
    await createUserMonthlyClose(user.id, parsed.data.requestId, parsed.data.periodKey);
  } catch (error) {
    if (error instanceof MonthlyCloseRuleError) return { message: error.message };
    return { message: "No fue posible cerrar el periodo mensual." };
  }

  revalidatePath("/app");
  revalidatePath("/app/analytics");
  revalidatePath("/app/operations");
  redirect("/app/analytics?view=goals&closed=1");
}
