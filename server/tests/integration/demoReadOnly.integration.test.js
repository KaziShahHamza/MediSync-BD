// server/tests/integration/demoReadOnly.integration.test.js

// Supertest integration tests for the demoReadOnly middleware across API routes.
// Confirms demo accounts can read data and log out, but all mutations return 403 DEMO_READ_ONLY.

import jwt from "jsonwebtoken";
import request from "supertest";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import app from "../../app.js";
import Medicine from "../../models/Medicine.js";
import User from "../../models/User.js";

const DEMO_USER_ID = "507f1f77bcf86cd799439033";
const STANDARD_USER_ID = "507f1f77bcf86cd799439044";
const TARGET_ID = "507f1f77bcf86cd799439088";

beforeAll(() => {
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || "test-jwt-secret-for-vitest";
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Signs a Bearer token for the specified user ID.
function tokenFor(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

// Mocks User.findById for demoReadOnly (.select("role").lean()) as a demo persona.
function mockDemoRole() {
  vi.spyOn(User, "findById").mockReturnValue({
    select: () => ({
      lean: async () => ({ role: "demo" }),
    }),
  });
}

describe("Demo read-only API protection", () => {
  it("allows demo accounts to perform safe GET reads", async () => {
    vi.spyOn(Medicine, "find").mockReturnValue({
      sort: vi.fn().mockResolvedValue([]),
    });

    const res = await request(app)
      .get("/api/medicines")
      .set("Authorization", `Bearer ${tokenFor(DEMO_USER_ID)}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("blocks POST, PUT, and DELETE mutations for demo accounts with 403 DEMO_READ_ONLY", async () => {
    mockDemoRole();
    const demoAuth = `Bearer ${tokenFor(DEMO_USER_ID)}`;

    const postRes = await request(app)
      .post("/api/medicines")
      .set("Authorization", demoAuth)
      .send({ name: "Blocked Med" });

    expect(postRes.status).toBe(403);
    expect(postRes.body.code).toBe("DEMO_READ_ONLY");

    const putRes = await request(app)
      .put(`/api/medicines/${TARGET_ID}`)
      .set("Authorization", demoAuth)
      .send({ name: "Blocked Update" });

    expect(putRes.status).toBe(403);
    expect(putRes.body.code).toBe("DEMO_READ_ONLY");

    const deleteRes = await request(app)
      .delete(`/api/medicines/${TARGET_ID}`)
      .set("Authorization", demoAuth);

    expect(deleteRes.status).toBe(403);
    expect(deleteRes.body.code).toBe("DEMO_READ_ONLY");

    const profileRes = await request(app)
      .put("/api/profile")
      .set("Authorization", demoAuth)
      .send({ fullName: "Attempted Edit" });

    expect(profileRes.status).toBe(403);
    expect(profileRes.body.code).toBe("DEMO_READ_ONLY");
  });

  it("still allows demo accounts to call POST /api/auth/logout", async () => {
    const res = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${tokenFor(DEMO_USER_ID)}`);

    expect(res.status).toBe(200);
  });

  it("allows standard (non-demo) accounts to pass through demoReadOnly and mutate data", async () => {
    vi.spyOn(User, "findById").mockReturnValue({
      select: () => ({
        lean: async () => ({ role: "user" }),
      }),
    });
    vi.spyOn(Medicine, "countDocuments").mockResolvedValue(0);
    vi.spyOn(Medicine, "create").mockImplementation(async (doc) => ({
      _id: TARGET_ID,
      ...doc,
    }));

    const res = await request(app)
      .post("/api/medicines")
      .set("Authorization", `Bearer ${tokenFor(STANDARD_USER_ID)}`)
      .send({
        name: "Metformin",
        type: "tablet",
        dosage: [{ time: "morning", quantity: 1 }],
        pricePerStrip: 80,
        piecesPerStrip: 10,
        startDate: "2026-01-15",
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Metformin");
  });
});
