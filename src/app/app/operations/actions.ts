"use server";

import "server-only";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  createBasicFinancialOperation,
  createCardPaymentOperation,
  createMsiPurchaseOperation,
  createRefundOperation,
  createTransferOperation,
  type FinancialOperationDto,
  listRecentOperations,
  replaceFinancialOperation,
  reverseFinancialOperation,
  savePurchaseSplits,
} from "@/data/financial-operations";
import { importCsvOperationsBatch } from "@/data/monthly-closes";
import { requireCurrentUser } from "@/data/session";
import { FinancialAccountAccessError } from "@/lib/financial-account";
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
    const rawSplits = formData.get("splitsJson");
    let splits: Array<{ description: string; amount: string }> | undefined;
    if (typeof rawSplits === "string" && rawSplits.trim()) {
      const parsedSplits = z.array(z.object({
        description: z.string().trim().min(2).max(100),
        amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
      })).min(2).max(20).safeParse(JSON.parse(rawSplits));
      if (parsedSplits.success) splits = parsedSplits.data;
    }

    await createBasicFinancialOperation(user.id, parsed.data.requestId, {
      ...parsed.data,
      splits,
    });
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    if (error instanceof FinancialAccountAccessError) return { message: error.message };
    return { message: "No fue posible guardar la operación. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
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
    const applyToInstallments = formData.get("applyToInstallments") !== "false";
    await createCardPaymentOperation(user.id, parsed.data.requestId, {
      ...parsed.data,
      applyToInstallments,
    });
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    if (error instanceof FinancialAccountAccessError) return { message: error.message };
    return { message: "No fue posible guardar el pago. Intenta nuevamente." };
  }
  revalidatePath("/app");
  revalidatePath("/app/operations");
  revalidatePath("/app/analytics");
  redirect("/app/operations?created=1");
}

const lifecycleSchema = z.object({
  requestId: z.string().uuid(),
  operationId: z.string().min(1).max(100),
});

export async function reverseOperationAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = lifecycleSchema.safeParse({
    requestId: formData.get("requestId"),
    operationId: formData.get("operationId"),
  });
  if (!parsed.success) {
    return { message: "No fue posible identificar la operación.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await reverseFinancialOperation(user.id, parsed.data.requestId, parsed.data.operationId);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible revertir la operación. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  redirect("/app/operations?reversed=1");
}

const replaceSchema = z.object({
  requestId: z.string().uuid(),
  operationId: z.string().min(1).max(100),
  type: z.enum(BASIC_OPERATION_TYPES),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  accountId: z.string().min(1).max(100),
});

export async function replaceOperationAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = replaceSchema.safeParse({
    requestId: formData.get("requestId"),
    operationId: formData.get("operationId"),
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
    await replaceFinancialOperation(user.id, parsed.data.requestId, parsed.data.operationId, {
      kind: "basic",
      request: {
        type: parsed.data.type,
        concept: parsed.data.concept,
        amount: parsed.data.amount,
        civilDate: parsed.data.civilDate,
        accountId: parsed.data.accountId,
      },
    });
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible crear el reemplazo. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  redirect("/app/operations?replaced=1");
}

const msiSchema = z.object({
  requestId: z.string().uuid(),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  creditAccountId: z.string().min(1).max(100),
  installmentCount: z.coerce.number().int().min(2).max(48),
});

export async function createMsiPurchaseAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = msiSchema.safeParse({
    requestId: formData.get("requestId"),
    concept: formData.get("concept"),
    amount: formData.get("amount"),
    civilDate: formData.get("civilDate"),
    creditAccountId: formData.get("creditAccountId"),
    installmentCount: formData.get("installmentCount"),
  });

  if (!parsed.success) {
    return { message: "Revisa los campos de la compra a MSI.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createMsiPurchaseOperation(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible guardar la compra a MSI. Intenta nuevamente." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  revalidatePath("/app/analytics");
  redirect("/app/operations?msiCreated=1");
}

const csvImportRowSchema = z.object({
  type: z.enum(BASIC_OPERATION_TYPES),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const csvBatchSchema = z.object({
  requestId: z.string().uuid(),
  accountId: z.string().min(1).max(100),
  rows: z.array(csvImportRowSchema).min(1).max(100),
});

export async function importCsvOperationsAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  let parsedRows: unknown;
  try {
    parsedRows = JSON.parse(String(formData.get("rowsJson") ?? "[]"));
  } catch {
    return { message: "El lote CSV enviado es inválido." };
  }

  const parsed = csvBatchSchema.safeParse({
    requestId: formData.get("requestId"),
    accountId: formData.get("accountId"),
    rows: parsedRows,
  });

  if (!parsed.success) {
    return { message: "Selecciona una cuenta activa y al menos un movimiento válido para importar." };
  }

  try {
    await importCsvOperationsBatch(
      user.id,
      parsed.data.requestId,
      parsed.data.accountId,
      parsed.data.rows,
    );
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    if (error instanceof FinancialAccountAccessError) return { message: error.message };
    return { message: "No fue posible importar el lote CSV. Revisa que los movimientos sean compatibles con la cuenta." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
  redirect("/app/operations?imported=1");
}

const refundSchema = z.object({
  requestId: z.string().uuid(),
  originalOperationId: z.string().min(1).max(100),
  concept: z.string().trim().min(2).max(120),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
  civilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function createRefundAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  const parsed = refundSchema.safeParse({
    requestId: formData.get("requestId"),
    originalOperationId: formData.get("originalOperationId"),
    concept: formData.get("concept"),
    amount: formData.get("amount"),
    civilDate: formData.get("civilDate"),
  });

  if (!parsed.success) {
    return { message: "Revisa los campos de la devolución.", errors: parsed.error.flatten().fieldErrors };
  }

  try {
    await createRefundOperation(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible registrar la devolución." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  revalidatePath("/app/analytics");
  redirect("/app/operations?refunded=1");
}

const splitDraftSchema = z.object({
  description: z.string().trim().min(2).max(100),
  amount: z.string().trim().regex(/^\d+(?:\.\d+)?$/),
});

const splitsPayloadSchema = z.object({
  requestId: z.string().uuid(),
  operationId: z.string().min(1).max(100),
  splits: z.array(splitDraftSchema).min(2).max(20),
});

export async function saveSplitsAction(
  _previousState: OperationFormState,
  formData: FormData,
): Promise<OperationFormState> {
  const user = await requireCurrentUser();
  let parsedSplits: unknown;
  try {
    parsedSplits = JSON.parse(String(formData.get("splitsJson") ?? "[]"));
  } catch {
    return { message: "Formato de desglose inválido." };
  }

  const parsed = splitsPayloadSchema.safeParse({
    requestId: formData.get("requestId"),
    operationId: formData.get("operationId"),
    splits: parsedSplits,
  });

  if (!parsed.success) {
    return { message: "Incluye al menos 2 partidas válidas que sumen exactamente el total." };
  }

  try {
    await savePurchaseSplits(user.id, parsed.data.requestId, parsed.data.operationId, parsed.data.splits);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { message: error.message };
    return { message: "No fue posible guardar el desglose." };
  }

  revalidatePath("/app/operations");
  redirect("/app/operations?splitSaved=1");
}

export async function createQuickOperationAction(input: {
  requestId: string;
  type: "INCOME" | "PURCHASE";
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
}): Promise<{ ok: boolean; message: string }> {
  const user = await requireCurrentUser();
  const parsed = operationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Revisa concepto, importe y cuenta." };
  }

  try {
    await createBasicFinancialOperation(user.id, parsed.data.requestId, parsed.data);
  } catch (error) {
    if (error instanceof FinancialOperationRuleError) return { ok: false, message: error.message };
    if (error instanceof FinancialAccountAccessError) return { ok: false, message: error.message };
    return { ok: false, message: "No fue posible guardar la operación." };
  }

  revalidatePath("/app");
  revalidatePath("/app/operations");
  revalidatePath("/app/radar");
  revalidatePath("/app/analytics");
  return { ok: true, message: "Operación guardada." };
}

const paginationSkipSchema = z.number().int().min(0).max(50_000);

export async function loadMoreOperationsAction(rawSkip: number): Promise<{
  ok: boolean;
  message?: string;
  operations: FinancialOperationDto[];
  rowRequestIds: Record<string, { reverse: string; replace: string; refund: string; split: string }>;
}> {
  const user = await requireCurrentUser();
  const parsed = paginationSkipSchema.safeParse(rawSkip);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Rango de paginación inválido.",
      operations: [],
      rowRequestIds: {},
    };
  }

  try {
    const operations = await listRecentOperations(user.id, {
      skip: parsed.data,
      take: 100,
    });
    const rowRequestIds: Record<
      string,
      { reverse: string; replace: string; refund: string; split: string }
    > = {};
    for (const op of operations) {
      rowRequestIds[op.id] = {
        reverse: randomUUID(),
        replace: randomUUID(),
        refund: randomUUID(),
        split: randomUUID(),
      };
    }
    return { ok: true, operations, rowRequestIds };
  } catch {
    return {
      ok: false,
      message: "No fue posible cargar movimientos anteriores.",
      operations: [],
      rowRequestIds: {},
    };
  }
}
