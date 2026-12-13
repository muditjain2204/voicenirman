const REDACTED_KEYS = new Set([
  "authorization",
  "x-goog-api-key",
  "api_key",
  "apikey",
  "token",
  "password",
  "secret",
  "service_role_key",
]);

function redactObject(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactObject);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactObject(v);
      }
    }
    return out;
  }
  return value;
}

export function logInfo(scope: string, message: string, meta?: Record<string, unknown>): void {
  const payload = meta ? ` ${JSON.stringify(redactObject(meta))}` : "";
  console.info(`[${scope}] ${message}${payload}`);
}

export function logError(scope: string, message: string, error?: unknown): void {
  const safeError =
    error instanceof Error ? { name: error.name, message: error.message } : redactObject(error);
  console.error(`[${scope}] ${message}`, safeError ?? "");
}
