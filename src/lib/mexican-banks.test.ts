import { describe, expect, it } from "vitest";

import {
  detectMexicanBank,
  MEXICAN_BANKS,
  resolveAccountInstitutionLabel,
} from "@/lib/mexican-banks";

describe("catálogo y detección de los 15 bancos más comunes en México", () => {
  it("contiene exactamente los 15 bancos principales de México sin duplicados", () => {
    expect(MEXICAN_BANKS).toHaveLength(15);
    const keys = new Set(MEXICAN_BANKS.map((bank) => bank.key));
    expect(keys.size).toBe(15);
  });

  it("detecta bancos por institución o por nombre de cuenta sin falsos positivos en 'Nu'", () => {
    expect(detectMexicanBank("BBVA")?.key).toBe("bbva");
    expect(detectMexicanBank(null, "Nómina Bancomer")?.key).toBe("bbva");
    expect(detectMexicanBank("Citibanamex")?.key).toBe("banamex");
    expect(detectMexicanBank("Nu")?.key).toBe("nu");
    expect(detectMexicanBank(null, "Tarjeta Nu")?.key).toBe("nu");
    expect(detectMexicanBank(null, "Ahorro nuevo anual")).toBeNull();
    expect(detectMexicanBank("Mercado Pago")?.key).toBe("mercadopago");
    expect(detectMexicanBank("BanBajío")?.key).toBe("banbajio");
    expect(detectMexicanBank("American Express")?.key).toBe("amex");
  });

  it("resuelve etiqueta limpia para efectivo, banco conocido u otro banco personalizado", () => {
    expect(
      resolveAccountInstitutionLabel({ institution: null, accountName: "Billetera", accountType: "CASH" }),
    ).toEqual({
      bank: null,
      displayLabel: "Efectivo en mano",
      isCashFallback: true,
    });

    const custom = resolveAccountInstitutionLabel({
      institution: "Klar",
      accountName: "Cuenta Klar",
      accountType: "CHECKING",
    });
    expect(custom.bank).toBeNull();
    expect(custom.displayLabel).toBe("Klar");

    const inferred = resolveAccountInstitutionLabel({
      institution: null,
      accountName: "Débito Santander",
      accountType: "CHECKING",
    });
    expect(inferred.bank?.key).toBe("santander");
    expect(inferred.displayLabel).toBe("Santander");
  });
});
