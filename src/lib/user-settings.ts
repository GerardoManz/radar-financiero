import { decimalToMinor } from "@/lib/money";

export const ALLOWED_MX_TIMEZONES = [
  { value: "America/Mexico_City", label: "Ciudad de México / Centro (CST)" },
  { value: "America/Monterrey", label: "Monterrey / Noreste (CST)" },
  { value: "America/Cancun", label: "Cancún / Quintana Roo (EST)" },
  { value: "America/Chihuahua", label: "Chihuahua (CST)" },
  { value: "America/Mazatlan", label: "Mazatlán / Pacífico (MST)" },
  { value: "America/Hermosillo", label: "Hermosillo / Sonora (MST)" },
  { value: "America/Tijuana", label: "Tijuana / Baja California (PST)" },
] as const;

export type AllowedMxTimezone = (typeof ALLOWED_MX_TIMEZONES)[number]["value"];

export class UserSettingsRuleError extends Error {}

export type UserSettingsUpdateInput = {
  name: string;
  timezone: string;
  antExpenseThreshold: string;
};

export type BuiltUserSettingsUpdate = {
  name: string;
  timezone: AllowedMxTimezone;
  antExpenseThresholdMinor: bigint;
};

export function buildUserSettingsUpdate(input: UserSettingsUpdateInput): BuiltUserSettingsUpdate {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) {
    throw new UserSettingsRuleError("Tu nombre debe tener entre 2 y 80 caracteres.");
  }

  const validZone = ALLOWED_MX_TIMEZONES.find((zone) => zone.value === input.timezone);
  if (!validZone) {
    throw new UserSettingsRuleError("Selecciona una zona horaria válida de México.");
  }

  const thresholdMinor = decimalToMinor(input.antExpenseThreshold);
  if (thresholdMinor <= 0n || thresholdMinor > 10_000_000n) {
    throw new UserSettingsRuleError("El umbral de gasto hormiga debe estar entre $0.01 y $100,000.00 MXN.");
  }

  return {
    name,
    timezone: validZone.value,
    antExpenseThresholdMinor: thresholdMinor,
  };
}
