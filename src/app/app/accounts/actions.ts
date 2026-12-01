"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { createFinancialAccount } from "@/data/financial-accounts";
import { requireCurrentUser } from "@/data/session";
import {
  buildFinancialAccount,
  FINANCIAL_ACCOUNT_TYPES,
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
