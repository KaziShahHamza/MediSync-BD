// server/tests/unit/fieldEncryption.test.ts

// Unit tests for AES-256-GCM field encryption and decryption utilities.
// Verifies key derivation, round-trip encryption, idempotency, rotation, and tamper detection.

import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  ENCRYPTION_PREFIX,
  decryptText,
  deriveEncryptionKey,
  encryptText,
  isEncryptedText,
} from "../../utils/fieldEncryption.js";

const TEST_KEY_HEX =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("deriveEncryptionKey", () => {
  it("accepts a 32-byte Buffer directly", () => {
    const buf = crypto.randomBytes(32);
    expect(deriveEncryptionKey(buf)).toEqual(buf);
  });

  it("rejects Buffers that are not 32 bytes", () => {
    expect(() => deriveEncryptionKey(Buffer.alloc(16))).toThrow(
      "Encryption key buffer must be exactly 32 bytes.",
    );
  });

  it("decodes 64-char hex strings and 44-char base64 strings", () => {
    const hexKey = deriveEncryptionKey(TEST_KEY_HEX);
    expect(hexKey).toHaveLength(32);

    const b64 = crypto.randomBytes(32).toString("base64");
    const b64Key = deriveEncryptionKey(b64);
    expect(b64Key).toHaveLength(32);
  });

  it("derives a deterministic 32-byte key from a passphrase via HKDF", () => {
    const k1 = deriveEncryptionKey("my-strong-passphrase");
    const k2 = deriveEncryptionKey("my-strong-passphrase");
    expect(k1).toHaveLength(32);
    expect(k1).toEqual(k2);
  });

  it("throws on empty or whitespace-only secret", () => {
    expect(() => deriveEncryptionKey("   ")).toThrow();
  });
});

describe("encryptText and decryptText", () => {
  it("round-trips plaintext using AES-256-GCM", () => {
    const plaintext = "Patient has mild seasonal allergies.";
    const encrypted = encryptText(plaintext, TEST_KEY_HEX);

    expect(typeof encrypted).toBe("string");
    expect(encrypted).not.toBe(plaintext);
    expect(encrypted.startsWith(ENCRYPTION_PREFIX)).toBe(true);
    expect(isEncryptedText(encrypted)).toBe(true);

    const decrypted = decryptText(encrypted, TEST_KEY_HEX);
    expect(decrypted).toBe(plaintext);
  });

  it("keeps null, undefined, and empty strings unchanged", () => {
    expect(encryptText(null, TEST_KEY_HEX)).toBeNull();
    expect(encryptText(undefined, TEST_KEY_HEX)).toBeUndefined();
    expect(encryptText("", TEST_KEY_HEX)).toBe("");

    expect(decryptText(null, TEST_KEY_HEX)).toBeNull();
    expect(decryptText(undefined, TEST_KEY_HEX)).toBeUndefined();
    expect(decryptText("", TEST_KEY_HEX)).toBe("");
  });

  it("does not double-encrypt already encrypted payloads", () => {
    const encrypted = encryptText("secret-note", TEST_KEY_HEX);
    expect(encryptText(encrypted, TEST_KEY_HEX)).toBe(encrypted);
  });

  it("returns legacy unencrypted strings unchanged on decryptText", () => {
    expect(decryptText("legacy-plaintext", TEST_KEY_HEX)).toBe(
      "legacy-plaintext",
    );
  });

  it("throws when ciphertext or auth tag is tampered with", () => {
    const encrypted = encryptText("sensitive-data", TEST_KEY_HEX) as string;
    const parts = encrypted.split(":");
    // Flip a character in the ciphertext segment.
    const last = parts[parts.length - 1];
    parts[parts.length - 1] =
      (last[0] === "A" ? "B" : "A") + last.slice(1);
    const tampered = parts.join(":");

    expect(() => decryptText(tampered, TEST_KEY_HEX)).toThrow();
  });

  it("throws when decrypting with the wrong key", () => {
    const encrypted = encryptText("sensitive-data", TEST_KEY_HEX);
    const wrongKey =
      "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";

    expect(() => decryptText(encrypted, wrongKey)).toThrow();
  });
});
