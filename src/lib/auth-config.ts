export type AuthSecurityConfig = {
  baseURL: string;
  secret: string;
  trustedOrigins: string[];
  useSecureCookies: boolean;
  ipAddressHeaders: string[];
};

export function buildAuthSecurityConfig(env: NodeJS.ProcessEnv): AuthSecurityConfig {
  const secret = env.BETTER_AUTH_SECRET?.trim() ?? "";
  const rawBaseUrl = env.BETTER_AUTH_URL?.trim() ?? "";

  if (secret.length < 32 || /replace|example|changeme/i.test(secret)) {
    throw new Error("BETTER_AUTH_SECRET debe contener al menos 32 caracteres aleatorios.");
  }
  if (!rawBaseUrl) throw new Error("BETTER_AUTH_URL es obligatoria.");

  const baseUrl = parseOrigin(rawBaseUrl, "BETTER_AUTH_URL");
  const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(baseUrl.hostname);

  if (env.NODE_ENV === "production" && baseUrl.protocol !== "https:" && !isLoopback) {
    throw new Error("BETTER_AUTH_URL debe usar HTTPS en producción.");
  }

  const additionalOrigins = splitList(env.BETTER_AUTH_TRUSTED_ORIGINS).map((origin) =>
    parseOrigin(origin, "BETTER_AUTH_TRUSTED_ORIGINS").origin
  );

  return {
    baseURL: baseUrl.origin,
    secret,
    trustedOrigins: [...new Set([baseUrl.origin, ...additionalOrigins])],
    useSecureCookies: baseUrl.protocol === "https:",
    ipAddressHeaders: splitList(env.AUTH_IP_ADDRESS_HEADERS),
  };
}

function parseOrigin(value: string, variableName: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variableName} contiene una URL inválida.`);
  }

  if (!(["http:", "https:"] as const).includes(url.protocol as "http:" | "https:") || url.origin === "null") {
    throw new Error(`${variableName} debe usar HTTP o HTTPS.`);
  }
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    throw new Error(`${variableName} debe contener únicamente un origen, sin ruta ni credenciales.`);
  }

  return url;
}

function splitList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
