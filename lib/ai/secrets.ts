import "server-only";
import { AppError } from "@/lib/errors";

let cachedKey: string | null = null;
let inflight: Promise<string> | null = null;

/**
 * Resolves the Gemini API key on the server only, in this order:
 * 1. `GEMINI_API_KEY` env var (local `.env.local`, or a Cloud Run secret
 *    injected from Secret Manager via `--set-secrets`).
 * 2. Google Cloud Secret Manager at runtime, when `GEMINI_SECRET_NAME` is set
 *    to a full resource name, e.g. `projects/<id>/secrets/gemini-api-key/versions/latest`.
 *    Uses Application Default Credentials (the Cloud Run service account).
 * The value is cached in memory and is never logged or sent to the client.
 */
export async function getGeminiApiKey(): Promise<string> {
  const fromEnv = process.env.GEMINI_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  if (cachedKey) return cachedKey;

  const secretName = process.env.GEMINI_SECRET_NAME?.trim();
  if (!secretName) {
    throw new AppError(
      "missing_api_key",
      "No Gemini API key configured. Set GEMINI_API_KEY in .env.local, or set GEMINI_SECRET_NAME to a Secret Manager version.",
      503,
    );
  }

  inflight ??= (async () => {
    const { SecretManagerServiceClient } = await import("@google-cloud/secret-manager");
    const client = new SecretManagerServiceClient();
    const [version] = await client.accessSecretVersion({ name: secretName });
    const value = version.payload?.data?.toString().trim();
    if (!value) throw new Error("Secret version is empty");
    return value;
  })();

  try {
    cachedKey = await inflight;
    return cachedKey;
  } catch (err) {
    inflight = null;
    console.error(
      `[Secret Manager] failed to read '${secretName}': ${err instanceof Error ? err.message.slice(0, 200) : "unknown error"}`,
    );
    throw new AppError(
      "missing_api_key",
      "Could not read the Gemini API key from Secret Manager. Check GEMINI_SECRET_NAME and that the service account has the Secret Accessor role.",
      503,
    );
  }
}
