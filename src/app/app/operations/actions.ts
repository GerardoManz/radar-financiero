"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createBasicFinancialOperation, createCardPaymentOperation, createTransferOperation } from "@/data/financial-operations";
import { requireCurrentUser } from "@/data/session";
import {
  BASIC_OPERATION_TYPES,
  FinancialOperationRuleError,
} from "@/lib/financial-operation";

const operationSchema = z.object({
  requestId: z.string().uuid(),
  type: z.enum(BASIC_OPERATION_TYPES),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  accountId: z.string().min(1).max(100),
});

export type OperationFormState = {
  message: string;
  errors?: Record<string, string[]>;
};

export const initialOperationFormState: OperationFormState = { message: "" };

export async function createOperationAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = operationSchema.safeParse({
    requestId: formData.get("requestId"),
    type: formData.get("type"),
    concept: formData.get("concept"),
    amount: formData.get("amount"),
    civilDate: formData.get("civilDate"),
    accountId: formData.get("accountId"),
  });

  if (!parsed.success) {
    return { message: "Revisa los campos marcados.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createBasicFinancialOperation(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible guardar la operación. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  redirect("/app/operations?created=1");
}

const transferSchema = z.object({
  requestId: z.string().uuid(),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceAccountId: z.string().min(1).max(100),
  destinationAccountId: z.string().min(1).max(100),
});

export async function createTransferAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = transferSchema.safeParse({
    requestId: formData.get("requestId"),
    concept: formData.get("concept"),
    amount: formData.get("amount"),
    civilDate: formData.get("civilDate"),
    sourceAccountId: formData.get("sourceAccountId"),
    destinationAccountId: formData.get("destinationAccountId"),
  });

  if (!parsed.success) {
    return { message: "Revisa los campos marcados.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createTransferOperation(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible guardar la transferencia. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  redirect("/app/operations?created=1");
}

const cardPaymentSchema = z.object({
  requestId: z.string().uuid(),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceAccountId: z.string().min(1).max(100),
  creditAccountId: z.string().min(1).max(100),
});

export async function createCardPaymentAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = cardPaymentSchema.safeParse({
    requestId: formData.get("requestId"),
    concept: formData.get("concept"),
    amount: formData.get("amount"),
    civilDate: formData.get("civilDate"),
    sourceAccountId: formData.get("sourceAccountId"),
    creditAccountId: formData.get("creditAccountId"),
  });
  if (!parsed.success) {
    return { message: "Revisa los campos marcados.", errors: parsed.error.flatten().fieldErrors };
  }
  try {
    await createCardPaymentOperation(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible guardar el pago. Intenta nuevamente." };
  }
  revalidatePath("/app");
  revalidatePath("/app/operations");
  redirect("/app/operations?created=1");
}
