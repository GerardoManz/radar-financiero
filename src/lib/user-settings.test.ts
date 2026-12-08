import { describe, expect, it } from "vitest";

import { buildUserSettingsUpdate, UserSettingsRuleError } from "@/lib/user-settings";

describe("reglas de configuración de usuario", () => {
  it("valida nombre, zona horaria MX y umbral hormiga exacto en centavos", () => {
    const built = buildUserSettingsUpdate({
      name: "  Gerardo  ",
      timezone: "America/Monterrey",
      antExpenseThreshold: "200.50",
    });

    expect(built.name).toBe("Gerardo");
    expect(built.timezone).toBe("America/Monterrey");
    expect(built.antExpenseThresholdMinor).toBe(20050n);
  });

  it("rechaza zonas no soportadas o umbrales inválidos", () => {
    expect(() =>
      buildUserSettingsUpdate({
        name: "Gerardo",
        timezone: "Mars/Olympus",
        antExpenseThreshold: "150",
      }),
    ).toThrow(UserSettingsRuleError);

    expect(() =>
      buildUserSettingsUpdate({
        name: "Gerardo",
        timezone: "America/Mexico_City",
        antExpenseThreshold: "0",
      }),
    ).toThrow(UserSettingsRuleError);
  });
});
