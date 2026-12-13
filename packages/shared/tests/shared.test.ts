import { describe, expect, it } from "vitest";
import {
  maskPhoneNumber,
  normalizePhoneToE164,
} from "../src/index";
import { decryptSecret, encryptSecret, maskSecret } from "../src/crypto";

describe("normalizePhoneToE164", () => {
  it("normalizes 10-digit Indian mobile numbers to +91", () => {
    const res = normalizePhoneToE164("9876543210");
    expect(res).toEqual({ ok: true, e164: "+919876543210", national: "9876543210" });
  });

  it("normalizes 0-prefixed and formatted Indian numbers", () => {
    expect(normalizePhoneToE164("098765-43210")).toEqual({
      ok: true,
      e164: "+919876543210",
      national: "9876543210",
    });
    expect(normalizePhoneToE164("+91 98765 43210")).toEqual({
      ok: true,
      e164: "+919876543210",
      national: "9876543210",
    });
  });

  it("rejects invalid Indian mobile starting digits or lengths", () => {
    expect(normalizePhoneToE164("1234567890").ok).toBe(false);
    expect(normalizePhoneToE164("+915555555555").ok).toBe(false);
    expect(normalizePhoneToE164("98765").ok).toBe(false);
  });

  it("accepts valid international E.164 numbers", () => {
    expect(normalizePhoneToE164("+14155552671")).toEqual({
      ok: true,
      e164: "+14155552671",
      national: "14155552671",
    });
  });
});

describe("AES-256-GCM secret helpers", () => {
  const testKey = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("encrypts and decrypts secrets round-trip", () => {
    const encrypted = encryptSecret("AIzaSyTestSecretKey123", testKey);
    expect(encrypted).toMatch(/^v1:/);
    expect(encrypted).not.toContain("AIzaSyTestSecretKey123");
    expect(decryptSecret(encrypted, testKey)).toBe("AIzaSyTestSecretKey123");
  });

  it("rejects malformed master keys or tampered ciphertexts", () => {
    expect(() => encryptSecret("secret", "short-key")).toThrow();
    const encrypted = encryptSecret("my-secret", testKey);
    const tampered = `${encrypted.slice(0, -2)}ff`;
    expect(() => decryptSecret(tampered, testKey)).toThrow();
  });

  it("masks secrets and phone numbers safely", () => {
    expect(maskSecret("AIzaSyTestSecretKey123")).toBe("••••••••y123");
    expect(maskPhoneNumber("+919876543210")).toBe("+919****3210");
  });
});
