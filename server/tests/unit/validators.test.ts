// server/tests/unit/validators.test.ts

// Unit tests for shared Zod validators and Bangladeshi phone normalization.
// Verifies phone, email, text bounds, and bounded number schemas.

import { describe, expect, it } from "vitest";
import {
  emailSchema,
  normalizeBdPhone,
  optionalText,
  phoneSchema,
  requiredPhoneSchema,
  requiredText,
} from "../../validators/common.js";

describe("normalizeBdPhone", () => {
  it("normalizes +880, 880, spaces, and dashes to 01XXXXXXXXX", () => {
    expect(normalizeBdPhone("+880 1711-000101")).toBe("01711000101");
    expect(normalizeBdPhone("8801812345678")).toBe("01812345678");
    expect(normalizeBdPhone(" 01912-345678 ")).toBe("01912345678");
  });

  it("returns non-string values unchanged", () => {
    expect(normalizeBdPhone(12345)).toBe(12345);
    expect(normalizeBdPhone(null)).toBeNull();
  });
});

describe("phoneSchema and requiredPhoneSchema", () => {
  it("allows empty string or null in optional phoneSchema", () => {
    expect(phoneSchema.safeParse("").success).toBe(true);
    expect(phoneSchema.safeParse(null).success).toBe(true);
    expect(phoneSchema.safeParse("+880 1711-000101").success).toBe(true);
  });

  it("rejects invalid BD mobile numbers", () => {
    expect(phoneSchema.safeParse("01112345678").success).toBe(false);
    expect(phoneSchema.safeParse("0171234").success).toBe(false);
  });

  it("requires a non-empty valid BD mobile number in requiredPhoneSchema", () => {
    const schema = requiredPhoneSchema("Phone is required.");
    const emptyRes = schema.safeParse("");
    expect(emptyRes.success).toBe(false);
    if (!emptyRes.success) {
      expect(emptyRes.error.issues[0].message).toBe("Phone is required.");
    }

    expect(schema.safeParse("01711000101").success).toBe(true);
  });
});

describe("emailSchema, optionalText, and requiredText", () => {
  it("validates email format and allows empty string in emailSchema", () => {
    expect(emailSchema.safeParse("user@example.com").success).toBe(true);
    expect(emailSchema.safeParse("").success).toBe(true);
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });

  it("enforces max length and required trimming on text schemas", () => {
    expect(optionalText(5).safeParse("  abc  ").success).toBe(true);
    expect(optionalText(5).safeParse("abcdef").success).toBe(false);

    expect(requiredText(10).safeParse("   ").success).toBe(false);
    expect(requiredText(10).safeParse("hello").success).toBe(true);
  });
});
