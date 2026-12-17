import "server-only";

import os from "node:os";

import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";

import { ensureUserOnboarding } from "@/data/user-onboarding";
import { buildAuthSecurityConfig } from "@/lib/auth-config";
import { db } from "@/lib/db";

const security = buildAuthSecurityConfig(process.env);

function getDevLanTrustedOrigins(baseUrlString: string): string[] {
  if (process.env.NODE_ENV === "production") return [];
  try {
    const parsed = new URL(baseUrlString);
    const portPart = parsed.port ? `:${parsed.port}` : "";
    const origins = new Set<string>([
      `http://localhost${portPart}`,
      `http://127.0.0.1${portPart}`,
      "https://*.trycloudflare.com",
      "https://*.lhr.life",
      "https://*.app.lhr.life",
      "https://*.ngrok-free.app",
      "https://*.ngrok-free.dev",
    ]);
    const hostName = os.hostname().trim().toLowerCase();
    if (hostName) {
      origins.add(`http://${hostName}.local${portPart}`);
    }
    for (const entries of Object.values(os.networkInterfaces())) {
      for (const net of entries ?? []) {
        if (net.family === "IPv4" && !net.internal) {
          origins.add(`http://${net.address}${portPart}`);
        }
      }
    }
    return [...origins];
  } catch {
    return [];
  }
}

export const auth = betterAuth({
  appName: "Radar Financiero",
  baseURL: security.baseURL,
  secret: security.secret,
  trustedOrigins: [...new Set([...security.trustedOrigins, ...getDevLanTrustedOrigins(security.baseURL)])],
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: process.env.ALLOW_SIGN_UP !== "true",
    minPasswordLength: 12,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    freshAge: 60 * 60,
    deferSessionRefresh: true,
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
    },
  },
  advanced: {
    useSecureCookies: security.useSecureCookies,
    disableCSRFCheck: false,
    disableOriginCheck: false,
    ipAddress: {
      ipAddressHeaders: security.ipAddressHeaders,
    },
  },
  user: {
    additionalFields: {},
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await ensureUserOnboarding(user.id);
        },
      },
    },
  },
});
