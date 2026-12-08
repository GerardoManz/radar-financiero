"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { requireCurrentUser } from "@/data/session";
import { revokeOtherUserSessions, updateUserSettings } from "@/data/user-settings";
import { auth } from "@/lib/auth";
import type { ActionFormState } from "@/lib/form-state";
import { UserSettingsRuleError } from "@/lib/user-settings";

const updateSettingsSchema = z.object({
  requestId: z.string().uuid(),
  name: z.string().trim().min(2, "Escribe tu nombre (mínimo 2 caracteres).").max(80),
  timezone: z.string().trim().min(3),
  antExpenseThreshold: z.string().trim().min(1, "Ingresa un umbral válido."),
});

export async function updateUserSettingsAction(
  _previous: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const user = await requireCurrentUser();

  const parsed = updateSettingsSchema.safeParse({
    requestId: formData.get("requestId"),
    name: formData.get("name"),
    timezone: formData.get("timezone"),
    antExpenseThreshold: formData.get("antExpenseThreshold"),
  });

  if (!parsed.success) {
    return {
      message: "Revisa los campos de tus preferencias.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await updateUserSettings(user.id, parsed.data.requestId, {
      name: parsed.data.name,
      timezone: parsed.data.timezone,
      antExpenseThreshold: parsed.data.antExpenseThreshold,
    });
  } catch (error) {
    if (error instanceof UserSettingsRuleError || error instanceof RangeError) {
      return { message: error.message };
    }
    if (error instanceof Error && error.message.includes("decimal")) {
      return { message: "Ingresa un monto decimal válido para el umbral." };
    }
    if (error instanceof Error && error.message.includes("idempotencia")) {
      return { message: error.message };
    }
    throw error;
  }

  revalidatePath("/app");
  revalidatePath("/app/radar");
  revalidatePath("/app/operations");
  revalidatePath("/app/settings");
  return { message: "Preferencias actualizadas correctamente." };
}

export async function revokeOtherSessionsAction(): Promise<{ ok: boolean; message: string }> {
  const user = await requireCurrentUser();
  const sessionResult = await auth.api.getSession({ headers: await headers() });
  const currentSessionId = sessionResult?.session?.id;

  const revokedCount = await revokeOtherUserSessions(user.id, currentSessionId);

  revalidatePath("/app/settings");
  if (revokedCount === 0) {
    return { ok: true, message: "No había otras sesiones activas además de este dispositivo." };
  }
  return {
    ok: true,
    message: `Se cerraron ${revokedCount} ${revokedCount === 1 ? "sesión" : "sesiones"} en otros dispositivos.`,
  };
}
