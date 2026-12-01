"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { archiveFinancialAccount, createFinancialAccount, updateFinancialAccount } from "@/data/financial-accounts";
import { requireCurrentUser } from "@/data/session";
import {
  buildFinancialAccount,
  FINANCIAL_ACCOUNT_TYPES,
  FinancialAccountAccessError,
  FinancialAccountRuleError,
} from "@/lib/financial-account";

const optionalDay = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.coerce.number().int().min(1).max(31).optional(),
);

const accountSchema = z.object({
  requestId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  type: z.enum(FINANCIAL_ACCOUNT_TYPES),
  institution: z.string().trim().max(80).optional(),
  lastFour: z.string().trim().regex(/^\d{4}$/).or(z.literal("")).optional(),
  openingBalance: z.string().trim().regex(/^-?\d+(?:\.\d+)?$/),
  statementDay: optionalDay,
  paymentDueDay: optionalDay,
  creditLimit: z.string().trim().regex(/^\d+(?:\.\d+)?$/).or(z.literal("")).optional(),
});

export type AccountFormState = {
  message: string;
  errors?: Record<string, string[]>;
};

export const initialAccountFormState: AccountFormState = { message: "" };

export async function createAccountAction(
  _previousState: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await requireCurrentUser();
  const parsed = accountSchema.safeParse({
    requestId: formData.get("requestId"),
    name: formData.get("name"),
    type: formData.get("type"),
    institution: formData.get("institution") ?? undefined,
    lastFour: formData.get("lastFour") ?? undefined,
    openingBalance: formData.get("openingBalance"),
    statementDay: formData.get("statementDay") ?? undefined,
    paymentDueDay: formData.get("paymentDueDay") ?? undefined,
    creditLimit: formData.get("creditLimit") ?? undefined,
  });

  if (!parsed.success) {
    return {
      message: "Revisa los campos marcados.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const account = buildFinancialAccount(parsed.data);
    await createFinancialAccount(user.id, parsed.data.requestId, account);
  } catch (error) {
    if (error instanceof FinancialAccountRuleError) return { message: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { message: "Ya existe una cuenta con ese nombre." };
    }
    return { message: "No fue posible guardar la cuenta. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  redirect("/app/accounts?created=1");
}

const accountEditSchema = z.object({
  requestId: z.string().uuid(),
  accountId: z.string().min(1).max(100),
  name: z.string().trim().min(2).max(80),
  institution: z.string().trim().max(80),
  lastFour: z.string().trim().regex(/^\d{4}$/).or(z.literal("")),
  type: z.enum(FINANCIAL_ACCOUNT_TYPES),
  statementDay: optionalDay,
  paymentDueDay: optionalDay,
  creditLimit: z.string().trim().regex(/^\d+(?:\.\d+)?$/).or(z.literal("")).optional(),
});

export async function updateAccountAction(
  _previousState: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await requireCurrentUser();
  const parsed = accountEditSchema.safeParse({
    requestId: formData.get("requestId"),
    accountId: formData.get("accountId"),
    name: formData.get("name"),
    institution: formData.get("institution") ?? "",
    lastFour: formData.get("lastFour") ?? "",
    type: formData.get("type"),
    statementDay: formData.get("statementDay") ?? undefined,
    paymentDueDay: formData.get("paymentDueDay") ?? undefined,
    creditLimit: formData.get("creditLimit") || undefined,
  });

  if (!parsed.success) {
    return { message: "Revisa los campos marcados.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await updateFinancialAccount(user.id, parsed.data.requestId, parsed.data.accountId, {
      name: parsed.data.name,
      institution: parsed.data.institution || null,
      lastFour: parsed.data.lastFour || null,
      type: parsed.data.type,
      statementDay: parsed.data.statementDay,
      paymentDueDay: parsed.data.paymentDueDay,
      creditLimit: parsed.data.creditLimit,
    });
  } catch (error) {
    if (error instanceof FinancialAccountRuleError || error instanceof FinancialAccountAccessError) {
      return { message: error.message };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { message: "Ya existe una cuenta con ese nombre." };
    }
    return { message: "No fue posible actualizar la cuenta. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  redirect("/app/accounts?updated=1");
}

const archiveSchema = z.object({
  requestId: z.string().uuid(),
  accountId: z.string().min(1).max(100),
});

export async function archiveAccountAction(
  _previousState: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await requireCurrentUser();
  const parsed = archiveSchema.safeParse({
    requestId: formData.get("requestId"),
    accountId: formData.get("accountId"),
  });

  if (!parsed.success) {
    return { message: "No fue posible identificar la cuenta.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await archiveFinancialAccount(user.id, parsed.data.requestId, parsed.data.accountId);
  } catch (error) {
    if (error instanceof FinancialAccountRuleError || error instanceof FinancialAccountAccessError) {
      return { message: error.message };
    }
    return { message: "No fue posible archivar la cuenta. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/accounts");
  redirect("/app/accounts?archived=1");
}
