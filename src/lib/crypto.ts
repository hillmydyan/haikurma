import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getEncryptionKey(): Buffer {
  const raw =
    process.env.TOKEN_ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    "dev-only-fallback-key-change-in-production-32bytes";
  return crypto.createHash("sha256").update(raw).digest();
}

/**
 * Encrypts sensitive strings (such as OAuth access/refresh tokens) using AES-256-GCM.
 */
export function encryptSecret(plainText: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts AES-256-GCM strings created by encryptSecret.
 */
export function decryptSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted payload format");
  }
  const [ivHex, authTagHex, encryptedHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Generates TikTok Shop Open API HMAC-SHA256 signature.
 * Spec: app_secret + path + sorted_query_params + raw_body + app_secret
 */
export function signTikTokShopRequest(params: {
  appSecret: string;
  path: string;
  queryParams: Record<string, string | number | undefined>;
  bodyString?: string;
}): string {
  const sortedKeys = Object.keys(params.queryParams)
    .filter((k) => k !== "sign" && k !== "access_token" && params.queryParams[k] !== undefined)
    .sort();

  const paramString = sortedKeys.map((k) => `${k}${params.queryParams[k]}`).join("");
  const baseString = `${params.appSecret}${params.path}${paramString}${params.bodyString ?? ""}${params.appSecret}`;
  return crypto.createHmac("sha256", params.appSecret).update(baseString).digest("hex");
}

const PKCE_CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

/**
 * Generates a TikTok Login Kit v2 PKCE pair (SHA-256 hex `code_challenge`).
 */
export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
} {
  const bytes = crypto.randomBytes(64);
  let codeVerifier = "";
  for (let i = 0; i < bytes.length; i++) {
    codeVerifier += PKCE_CHARSET[bytes[i] % PKCE_CHARSET.length];
  }
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("hex");
  return { codeVerifier, codeChallenge };
}
