import { describe, expect, it } from "vitest";

import { validateDatabaseUrl } from "@/lib/db-config";

describe("validación de configuración y TLS de PostgreSQL (SEC-05)", () => {
  it("acepta localhost en desarrollo y producción local", () => {
    const localUrl = "postgresql://radar:secret@localhost:5433/radar_financiero?schema=public";
    expect(validateDatabaseUrl(localUrl, "development")).toBe(localUrl);
    expect(validateDatabaseUrl(localUrl, "production")).toBe(localUrl);
  });

  it("rechaza conexiones remotas en producción sin TLS explícito", () => {
    const remoteNoTls = "postgresql://radar:secret@db.example.com:5432/radar_financiero";
    const remoteDisabled = "postgresql://radar:secret@db.example.com:5432/radar_financiero?sslmode=disable";

    expect(() => validateDatabaseUrl(remoteNoTls, "production")).toThrow(/TLS/i);
    expect(() => validateDatabaseUrl(remoteDisabled, "production")).toThrow(/TLS/i);
  });

  it("acepta conexiones remotas en producción con sslmode=require o verify-full", () => {
    const requireTls = "postgresql://radar:secret@db.example.com:5432/radar_financiero?sslmode=require";
    const verifyFull = "postgresql://radar:secret@db.example.com:5432/radar_financiero?sslmode=verify-full";

    expect(validateDatabaseUrl(requireTls, "production")).toBe(requireTls);
    expect(validateDatabaseUrl(verifyFull, "production")).toBe(verifyFull);
  });

  it("rechaza URLs vacías o de otro protocolo", () => {
    expect(() => validateDatabaseUrl("", "development")).toThrow();
    expect(() => validateDatabaseUrl("mysql://user:pass@localhost/db", "development")).toThrow();
  });
});
