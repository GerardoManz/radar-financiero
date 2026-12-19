import "dotenv/config";

import { spawn, type ChildProcess } from "node:child_process";

import { auth } from "../src/lib/auth";
import { db } from "../src/lib/db";

const PORT = 3101;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TEST_EMAIL = "http-e2e-verification@radar-financiero.local";
const TEST_PASSWORD = "RadarHttpE2ePassword!2026";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`HTTP E2E assertion failed: ${message}`);
  }
}

async function cleanupUser() {
  const existing = await db.user.findUnique({
    where: { email: TEST_EMAIL },
    select: { id: true },
  });
  if (!existing) return;

  const userId = existing.id;
  await db.$transaction(async (tx) => {
    await tx.auditEvent.deleteMany({ where: { userId } });
    await tx.paymentApplication.deleteMany({ where: { userId } });
    await tx.payment.deleteMany({ where: { userId } });
    await tx.installment.deleteMany({ where: { userId } });
    await tx.installmentPlan.deleteMany({ where: { userId } });
    await tx.refund.deleteMany({ where: { userId } });
    await tx.purchaseSplit.deleteMany({ where: { userId } });
    await tx.purchaseDetail.deleteMany({ where: { userId } });
    await tx.accountMovement.deleteMany({ where: { userId } });
    await tx.monthlyCloseOperation.deleteMany({ where: { userId } });
    await tx.monthlyClose.deleteMany({ where: { userId } });
    await tx.subscriptionOccurrence.deleteMany({ where: { userId } });
    await tx.subscriptionPrice.deleteMany({ where: { userId } });
    await tx.subscription.deleteMany({ where: { userId } });
    await tx.budget.deleteMany({ where: { userId } });
    await tx.goal.deleteMany({ where: { userId } });
    await tx.financialOperation.deleteMany({ where: { userId } });
    await tx.idempotencyRecord.deleteMany({ where: { userId } });
    await tx.creditCardConfig.deleteMany({ where: { userId } });
    await tx.financialAccount.deleteMany({ where: { userId } });
    await tx.merchant.deleteMany({ where: { userId } });
    await tx.subcategory.deleteMany({ where: { userId } });
    await tx.category.deleteMany({ where: { userId } });
    await tx.userSettings.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.user.deleteMany({ where: { id: userId } });
  });
}

function startProductionServer(): ChildProcess {
  const isWindows = process.platform === "win32";
  const command = isWindows ? "cmd.exe" : "npx";
  const args = isWindows
    ? ["/c", "npx", "next", "start", "-H", "127.0.0.1", "-p", String(PORT)]
    : ["next", "start", "-H", "127.0.0.1", "-p", String(PORT)];

  return spawn(command, args, {
    cwd: process.cwd(),
    env: {
      ...process.env,
      BETTER_AUTH_URL: BASE_URL,
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

async function waitForHealth(timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/api/health`, { cache: "no-store" });
      if (response.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  throw new Error(`Production server did not become healthy on ${BASE_URL} within ${timeoutMs}ms.`);
}

async function stopServer(child: ChildProcess): Promise<void> {
  if (!child.pid || child.killed) return;
  if (process.platform === "win32") {
    await new Promise<void>((resolve) => {
      const killer = spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
      killer.on("exit", () => resolve());
      killer.on("error", () => resolve());
    });
    return;
  }
  child.kill("SIGTERM");
}

function extractCookieHeader(headers: Headers): string {
  const setCookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : (headers.get("set-cookie") ? [headers.get("set-cookie") as string] : []);

  return setCookies
    .map((entry) => entry.split(";")[0]?.trim())
    .filter((pair): pair is string => Boolean(pair))
    .join("; ");
}

async function run() {
  await cleanupUser();

  // Create synthetic user through Better Auth server API (works even when ALLOW_SIGN_UP=false)
  await auth.api.signUpEmail({
    body: {
      name: "HTTP E2E Verifier",
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    },
  });

  const server = startProductionServer();
  let stderrBuffer = "";
  server.stderr?.on("data", (chunk) => {
    stderrBuffer += String(chunk);
  });

  try {
    await waitForHealth();

    // 1. Operational health + security headers (OPS-02 + SEC-03)
    const healthRes = await fetch(`${BASE_URL}/api/health`, { cache: "no-store" });
    assert(healthRes.status === 200, `GET /api/health esperaba 200 y devolvió ${healthRes.status}`);
    assert(
      healthRes.headers.get("cache-control")?.includes("no-store"),
      "GET /api/health debe devolver Cache-Control: no-store",
    );
    assert(
      healthRes.headers.get("x-frame-options") === "DENY",
      "Headers de seguridad deben incluir X-Frame-Options: DENY",
    );
    assert(
      healthRes.headers.get("x-content-type-options") === "nosniff",
      "Headers de seguridad deben incluir X-Content-Type-Options: nosniff",
    );
    assert(
      Boolean(healthRes.headers.get("content-security-policy")),
      "Headers de seguridad deben incluir Content-Security-Policy",
    );
    const healthBody = (await healthRes.json()) as { status: string; version?: string; database: string };
    assert(
      healthBody.status === "ok" && healthBody.database === "up" && healthBody.version === "1.0.0",
      "GET /api/health debe reportar status ok, version 1.0.0 y database up",
    );

    // 2. Public pages + PWA manifest, service worker, offline fallback & icon (PWA-01)
    const [homeRes, loginRes, registerRes, manifestRes, swRes, offlineRes, iconRes] = await Promise.all([
      fetch(`${BASE_URL}/`),
      fetch(`${BASE_URL}/login`),
      fetch(`${BASE_URL}/register`),
      fetch(`${BASE_URL}/manifest.webmanifest`),
      fetch(`${BASE_URL}/sw.js`),
      fetch(`${BASE_URL}/offline.html`),
      fetch(`${BASE_URL}/radar-icon.svg`),
    ]);
    assert(homeRes.status === 200, `GET / esperaba 200 y devolvió ${homeRes.status}`);
    const homeHtml = await homeRes.text();
    assert(homeHtml.includes("Radar Financiero"), "GET / debe renderizar Radar Financiero");
    assert(loginRes.status === 200, `GET /login esperaba 200 y devolvió ${loginRes.status}`);
    assert(registerRes.status === 200, `GET /register esperaba 200 y devolvió ${registerRes.status}`);
    assert(manifestRes.status === 200, `GET /manifest.webmanifest esperaba 200 y devolvió ${manifestRes.status}`);
    const manifestJson = (await manifestRes.json()) as {
      name?: string;
      display?: string;
      start_url?: string;
      scope?: string;
      icons?: Array<{ src?: string }>;
    };
    assert(manifestJson.name === "Radar Financiero", "manifest.webmanifest debe exponer el nombre del producto");
    assert(manifestJson.display === "standalone", "manifest.webmanifest debe usar display standalone");
    assert(manifestJson.start_url === "/" && manifestJson.scope === "/", "manifest.webmanifest debe definir start_url y scope en /");
    assert(Array.isArray(manifestJson.icons) && manifestJson.icons.length >= 2, "manifest.webmanifest debe exponer íconos any y maskable");

    assert(swRes.status === 200, `GET /sw.js esperaba 200 y devolvió ${swRes.status}`);
    const swText = await swRes.text();
    assert(swText.includes("/offline.html") && swText.includes("/api/"), "sw.js debe precachear /offline.html y excluir /api/");
    assert(offlineRes.status === 200, `GET /offline.html esperaba 200 y devolvió ${offlineRes.status}`);
    assert(iconRes.status === 200, `GET /radar-icon.svg esperaba 200 y devolvió ${iconRes.status}`);

    // 3. Unauthenticated private routes must redirect to /login (3xx or Next.js PPR streamed NEXT_REDIRECT) and APIs must return 401
    for (const privatePath of ["/app", "/app/accounts", "/app/operations", "/app/analytics", "/app/settings"]) {
      const res = await fetch(`${BASE_URL}${privatePath}`, { redirect: "manual" });
      const isHttpRedirect =
        res.status >= 300 && res.status < 400 && (res.headers.get("location") ?? "").includes("/login");
      if (!isHttpRedirect) {
        const body = await res.text();
        const isStreamedRedirect =
          res.status === 200 &&
          body.includes("NEXT_REDIRECT") &&
          body.includes("/login");
        assert(
          isStreamedRedirect,
          `${privatePath} sin sesión debe redirigir a /login (recibido ${res.status})`,
        );
      }
    }

    for (const apiPath of ["/api/accounts-summary", "/api/export?format=json"]) {
      const res = await fetch(`${BASE_URL}${apiPath}`);
      assert(res.status === 401, `${apiPath} sin sesión debe devolver 401 (recibido ${res.status})`);
    }

    // 4. Sign in via real HTTP endpoint and obtain session cookie
    const signInRes = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      }),
    });
    assert(signInRes.status === 200, `POST /api/auth/sign-in/email esperaba 200 y devolvió ${signInRes.status}`);
    const cookieHeader = extractCookieHeader(signInRes.headers);
    assert(cookieHeader.length > 0, "El login HTTP debe emitir cookie de sesión");

    // 5. Authenticated SSR pages + private APIs
    for (const privatePath of ["/app", "/app/accounts", "/app/operations", "/app/analytics", "/app/settings"]) {
      const res = await fetch(`${BASE_URL}${privatePath}`, {
        headers: { Cookie: cookieHeader },
        redirect: "manual",
      });
      assert(res.status === 200, `${privatePath} autenticado esperaba 200 y devolvió ${res.status}`);
      const html = await res.text();
      assert(html.includes("Radar Financiero"), `${privatePath} autenticado debe renderizar el shell privado`);
    }

    const summaryRes = await fetch(`${BASE_URL}/api/accounts-summary`, {
      headers: { Cookie: cookieHeader },
    });
    assert(summaryRes.status === 200, `GET /api/accounts-summary autenticado esperaba 200 y devolvió ${summaryRes.status}`);

    const exportJsonRes = await fetch(`${BASE_URL}/api/export?format=json`, {
      headers: { Cookie: cookieHeader },
    });
    assert(exportJsonRes.status === 200, `GET /api/export?format=json esperaba 200 y devolvió ${exportJsonRes.status}`);
    const exportedJson = (await exportJsonRes.json()) as { accounts?: unknown[]; operations?: unknown[] };
    assert(Array.isArray(exportedJson.accounts) && Array.isArray(exportedJson.operations), "Exportación JSON debe incluir accounts y operations");

    const exportCsvRes = await fetch(`${BASE_URL}/api/export?format=csv`, {
      headers: { Cookie: cookieHeader },
    });
    assert(exportCsvRes.status === 200, `GET /api/export?format=csv esperaba 200 y devolvió ${exportCsvRes.status}`);
    assert(
      exportCsvRes.headers.get("x-export-limit") === "10000",
      "GET /api/export?format=csv debe incluir cabecera x-export-limit=10000",
    );
    assert(
      exportJsonRes.headers.get("x-export-limit") === "10000",
      "GET /api/export?format=json debe incluir cabecera x-export-limit=10000",
    );

    // 6. Verify en-MX cookie is accepted cleanly on authenticated SSR routes
    const enCookieHeader = `${cookieHeader}; rf_locale=en-MX`;
    const enAppRes = await fetch(`${BASE_URL}/app`, {
      headers: { Cookie: enCookieHeader },
      redirect: "manual",
    });
    assert(enAppRes.status === 200, `GET /app con cookie rf_locale=en-MX esperaba 200 y devolvió ${enAppRes.status}`);

    console.log(
      JSON.stringify({
        ok: true,
        healthCheck: true,
        securityHeaders: true,
        publicRoutes: true,
        manifestValid: true,
        pwaAssetsValid: true,
        enMxRouteValid: true,
        unauthenticatedGuards: true,
        authenticatedSsrRoutes: 5,
        authenticatedApis: ["accounts-summary", "export-json", "export-csv"],
      }),
    );
  } catch (error) {
    if (stderrBuffer.trim()) {
      console.error("Production server stderr:", stderrBuffer.slice(-800));
    }
    throw error;
  } finally {
    await stopServer(server);
    await cleanupUser();
    await db.$disconnect();
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
