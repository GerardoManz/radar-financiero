import "dotenv/config";

import { db } from "../src/lib/db";

const email = "auth-verification@radar-financiero.local";
const password = "Synthetic-Auth-Password-2026";
const baseUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

async function cleanup() {
  await db.rateLimit.deleteMany({
    where: {
      OR: [
        { key: { contains: "/sign-in/email" } },
        { key: { contains: "/sign-up/email" } },
      ],
    },
  });

  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return;

  await db.$transaction(async (tx) => {
    await tx.category.deleteMany({ where: { userId: user.id } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.account.deleteMany({ where: { userId: user.id } });
    await tx.userSettings.deleteMany({ where: { userId: user.id } });
    await tx.user.delete({ where: { id: user.id } });
  });
}

async function authRequest(
  auth: { handler: (request: Request) => Promise<Response> },
  path: string,
  options: { body?: object; cookie?: string; origin?: string; method?: string } = {},
) {
  const headers = new Headers({ origin: options.origin ?? baseUrl });
  if (options.body) headers.set("content-type", "application/json");
  if (options.cookie) headers.set("cookie", options.cookie);

  return auth.handler(new Request(`${baseUrl}/api/auth${path}`, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  }));
}

async function verify() {
  await cleanup();
  process.env.ALLOW_SIGN_UP = "true";
  const { auth } = await import("../src/lib/auth");

  try {
    const signUp = await authRequest(auth, "/sign-up/email", {
      body: { name: "Auth Verification", email, password },
    });
    if (!signUp.ok) throw new Error("No fue posible crear el usuario sintético de autenticación.");

    const untrustedOrigin = await authRequest(auth, "/sign-in/email", {
      origin: "https://untrusted.example",
      body: { email, password },
    });
    if (untrustedOrigin.status < 400) throw new Error("Better Auth aceptó un origen no confiable.");

    const signIn = await authRequest(auth, "/sign-in/email", {
      body: { email, password, rememberMe: true },
    });
    const setCookie = signIn.headers.get("set-cookie");
    const sessionCookie = setCookie?.split(";", 1)[0];
    if (!signIn.ok || !sessionCookie) throw new Error("El inicio de sesión sintético no creó una cookie.");

    const session = await authRequest(auth, "/get-session", { cookie: sessionCookie });
    const sessionBody = await session.json() as { user?: { email?: string } } | null;
    if (!session.ok || sessionBody?.user?.email !== email) {
      throw new Error("La sesión autenticada no devolvió al usuario esperado.");
    }

    const signOut = await authRequest(auth, "/sign-out", { body: {}, cookie: sessionCookie });
    if (!signOut.ok) throw new Error("No fue posible cerrar la sesión sintética.");

    let rateLimited = false;
    for (let attempt = 0; attempt < 7; attempt += 1) {
      const response = await authRequest(auth, "/sign-in/email", {
        body: { email, password: "incorrect-password" },
      });
      if (response.status === 429) {
        rateLimited = true;
        break;
      }
    }
    if (!rateLimited) throw new Error("El límite de intentos de inicio de sesión no se activó.");

    console.log(JSON.stringify({
      ok: true,
      trustedOriginEnforced: true,
      loginVerified: true,
      sessionVerified: true,
      logoutVerified: true,
      rateLimitVerified: true,
    }));
  } finally {
    await cleanup();
  }
}

verify()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "La verificación de autenticación falló.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
