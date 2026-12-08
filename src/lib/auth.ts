import "server-only";

import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";

import { buildAuthSecurityConfig } from "@/lib/auth-config";
import { db } from "@/lib/db";

const security = buildAuthSecurityConfig(process.env);

export const auth = betterAuth({
  appName: "Radar Financiero",
  baseURL: security.baseURL,
  secret: security.secret,
  trustedOrigins: security.trustedOrigins,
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
    storage: "memory",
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
});
