import { describe, expect, it } from "vitest";

import {
  enMX,
  esMX,
  getDictionary,
  resolveAppLocale,
} from "@/i18n/dictionaries";

function collectLeafPaths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectLeafPaths(item, `${prefix}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([key, child]) =>
        collectLeafPaths(child, prefix ? `${prefix}.${key}` : key),
      );
  }
  return [prefix];
}

function collectStringValues(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectStringValues(item));
  }
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap((child) =>
      collectStringValues(child),
    );
  }
  return typeof value === "string" ? [value] : [];
}

describe("diccionarios i18n es-MX y en-MX", () => {
  it("resuelve locales soportados manteniendo es-MX por defecto", () => {
    expect(resolveAppLocale(undefined)).toBe("es-MX");
    expect(resolveAppLocale(null)).toBe("es-MX");
    expect(resolveAppLocale("es-MX")).toBe("es-MX");
    expect(resolveAppLocale("en-MX")).toBe("en-MX");
    expect(resolveAppLocale("en-US")).toBe("en-MX");
    expect(resolveAppLocale("en")).toBe("en-MX");
    expect(resolveAppLocale("fr-FR")).toBe("es-MX");
  });

  it("mantiene paridad exacta de claves y textos no vacíos entre es-MX y en-MX", () => {
    const esPaths = collectLeafPaths(esMX);
    const enPaths = collectLeafPaths(enMX);

    expect(enPaths).toEqual(esPaths);
    expect(esPaths.length).toBeGreaterThan(80);

    for (const text of collectStringValues(esMX)) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
    for (const text of collectStringValues(enMX)) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });

  it("retorna el diccionario correspondiente en getDictionary", () => {
    expect(getDictionary("es-MX").common.signOut).toBe("Salir");
    expect(getDictionary("en-MX").common.signOut).toBe("Sign out");
  });
});
