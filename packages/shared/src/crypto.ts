import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function parseMasterKey(hexKey: string): Buffer {
  const normalized = hexKey.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    throw new Error("ENCRYPTION_MASTER_KEY must be a 64-character hex string (32 bytes).");
  }
  return Buffer.from(normalized, "hex");
}

/**
 * Encrypts a server-side secret using AES-256-GCM.
 * Format: v1:<ivHex>:<authTagHex>:<cipherTextHex>
 */
export function encryptSecret(plaintext: string, masterKeyHex: string): string {
  if (!plaintext) {
    throw new Error("Cannot encrypt an empty secret.");
  }
  const key = parseMasterKey(masterKeyHex);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts a secret encrypted with encryptSecret.
 */
export function decryptSecret(payload: string, masterKeyHex: string): string {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted secret format.");
  }
  const [, ivHex, tagHex, dataHex] = parts;
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error("Corrupted encrypted secret payload.");
  }

  const key = parseMasterKey(masterKeyHex);
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function maskSecret(secret: string): string {
  const trimmed = secret.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 4) return "••••";
  return `••••••••${trimmed.slice(-4)}`;
}
