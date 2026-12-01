import { describe, expect, it } from "vitest";

import { buildAuthSecurityConfig } from "@/lib/auth-config";

const validSecret = "radar-financiero-test-secret-with-40-characters";

describe("configuración segura de autenticación", () => {
  it("habilita cookies seguras y limita orígenes explícitamente", () => {
    const config = buildAuthSecurityConfig({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: validSecret,
      BETTER_AUTH_URL: "https://radar.example.com",
      BETTER_AUTH_TRUSTED_ORIGINS: "https://app.example.com, https://radar.example.com",
      AUTH_IP_ADDRESS_HEADERS: "cf-connecting-ip",
    });

    expect(config).toEqual({
      baseURL: "https://radar.example.com",
      secret: validSecret,
      trustedOrigins: ["https://radar.example.com", "https://app.example.com"],
      useSecureCookies: true,
      ipAddressHeaders: ["cf-connecting-ip"],
    });
  });

  it("rechaza secretos de ejemplo y URLs HTTP de producción", () => {
    expect(() => buildAuthSecurityConfig({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: "replace_with_at_least_32_random_characters",
      BETTER_AUTH_URL: "https://radar.example.com",
    })).toThrow(/BETTER_AUTH_SECRET/);

    expect(() => buildAuthSecurityConfig({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: validSecret,
      BETTER_AUTH_URL: "http://radar.example.com",
    })).toThrow(/HTTPS/);
  });

  it("permite HTTP únicamente para loopback en producción", () => {
    expect(buildAuthSecurityConfig({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: validSecret,
      BETTER_AUTH_URL: "http://localhost:3000",
    }).useSecureCookies).toBe(false);
  });

  it("rechaza orígenes con rutas o credenciales", () => {
    expect(() => buildAuthSecurityConfig({
      NODE_ENV: "development",
      BETTER_AUTH_SECRET: validSecret,
      BETTER_AUTH_URL: "https://radar.example.com/api/auth",
    })).toThrow(/origen/);
  });
});
