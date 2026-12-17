const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const REQUIRED_TLS_MODES = new Set(["require", "verify-ca", "verify-full"]);

export function validateDatabaseUrl(
  connectionString: string | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): string {
  const trimmed = connectionString?.trim();
  if (!trimmed) {
    throw new Error("DATABASE_URL no está configurada.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("DATABASE_URL no tiene un formato de URL PostgreSQL válido.");
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error("DATABASE_URL debe usar el protocolo postgresql:// o postgres://.");
  }

  const isProduction = nodeEnv === "production";
  const host = parsed.hostname.toLowerCase();
  const isLocalHost = LOCAL_HOSTS.has(host);

  if (isProduction && !isLocalHost) {
    const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase() ?? "";
    const sslFlag = parsed.searchParams.get("ssl")?.toLowerCase() ?? "";
    const hasValidTls = REQUIRED_TLS_MODES.has(sslMode) || sslFlag === "true";
    if (!hasValidTls) {
      throw new Error(
        "En producción con PostgreSQL remoto, DATABASE_URL debe exigir TLS (sslmode=require, verify-ca o verify-full).",
      );
    }
  }

  return trimmed;
}
