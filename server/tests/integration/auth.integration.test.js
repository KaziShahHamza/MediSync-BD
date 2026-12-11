// server/tests/integration/auth.integration.test.js

// Supertest integration tests for authentication endpoints and session cookie handling.
// Verifies 401 enforcement, Bearer and cookie auth, Zod validation, login, and logout.

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import app from "../../app.js";
import User from "../../models/User.js";
import { AUTH_COOKIE_NAME } from "../../utils/authCookie.js";

const TEST_USER_ID = "507f1f77bcf86cd799439011";

beforeAll(() => {
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || "test-jwt-secret-for-vitest";
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Signs a valid test JWT matching server/middlewares/auth.ts expectations.
function signToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

describe("Auth API integration", () => {
  it("returns 401 for GET /api/auth/me without credentials", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 for GET /api/auth/me with an invalid Bearer token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");

    expect(res.status).toBe(401);
  });

  it("authenticates GET /api/auth/me with a valid Bearer token", async () => {
    vi.spyOn(User, "findById").mockResolvedValue({
      _id: TEST_USER_ID,
      name: "Test User",
      username: "testuser",
      email: "test@example.com",
      role: "user",
      password: "hashed-password",
    });

    const token = signToken(TEST_USER_ID);
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      _id: TEST_USER_ID,
      username: "testuser",
      email: "test@example.com",
      role: "user",
      hasPassword: true,
    });
    expect(res.body.user.password).toBeUndefined();
  });

  it("authenticates GET /api/auth/me with a valid httpOnly session cookie", async () => {
    vi.spyOn(User, "findById").mockResolvedValue({
      _id: TEST_USER_ID,
      name: "Cookie User",
      username: "cookieuser",
      email: "cookie@example.com",
      role: "user",
    });

    const token = signToken(TEST_USER_ID);
    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${AUTH_COOKIE_NAME}=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe("cookieuser");
  });

  it("rejects malformed POST /api/auth/login payloads with 400", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ identifier: "", password: "" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBeTruthy();
  });

  it("issues an httpOnly session cookie on valid POST /api/auth/login", async () => {
    const passwordHash = await bcrypt.hash("ValidPass123!", 4);

    vi.spyOn(User, "findOne").mockResolvedValue({
      _id: TEST_USER_ID,
      name: "Login User",
      username: "loginuser",
      email: "login@example.com",
      password: passwordHash,
      role: "user",
      isEmailVerified: true,
    });

    const res = await request(app).post("/api/auth/login").send({
      identifier: "login@example.com",
      password: "ValidPass123!",
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("login@example.com");
    expect(res.body.token).toBeTruthy();

    const setCookieHeader = res.headers["set-cookie"]?.join(";") || "";
    expect(setCookieHeader).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(setCookieHeader).toContain("HttpOnly");
  });

  it("clears the session cookie on POST /api/auth/logout", async () => {
    const res = await request(app).post("/api/auth/logout");

    expect(res.status).toBe(200);
    const setCookieHeader = res.headers["set-cookie"]?.join(";") || "";
    expect(setCookieHeader).toContain(`${AUTH_COOKIE_NAME}=;`);
  });
});
