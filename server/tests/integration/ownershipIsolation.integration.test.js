// server/tests/integration/ownershipIsolation.integration.test.js

// Supertest integration tests verifying req.userId ownership isolation on user-owned routes.
// Ensures users cannot read, create, update, or delete another user's medicine records.

import jwt from "jsonwebtoken";
import request from "supertest";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import app from "../../app.js";
import Medicine from "../../models/Medicine.js";
import User from "../../models/User.js";

const USER_A_ID = "507f1f77bcf86cd799439011";
const USER_B_ID = "507f1f77bcf86cd799439022";
const OTHER_MEDICINE_ID = "507f1f77bcf86cd799439099";

beforeAll(() => {
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || "test-jwt-secret-for-vitest";
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Signs a Bearer token for the given user ID.
function tokenFor(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

// Mocks demoReadOnly's User.findById(id).select("role").lean() lookup as a standard user.
function mockStandardUserRole() {
  vi.spyOn(User, "findById").mockReturnValue({
    select: () => ({
      lean: async () => ({ role: "user" }),
    }),
  });
}

describe("req.userId ownership isolation", () => {
  it("returns 401 when accessing /api/medicines without authentication", async () => {
    const res = await request(app).get("/api/medicines");
    expect(res.status).toBe(401);
  });

  it("scopes GET /api/medicines strictly to the JWT req.userId", async () => {
    const sortMock = vi.fn().mockResolvedValue([
      { _id: "507f1f77bcf86cd799439055", user: USER_A_ID, name: "Napa" },
    ]);
    const findSpy = vi
      .spyOn(Medicine, "find")
      .mockReturnValue({ sort: sortMock });

    const res = await request(app)
      .get("/api/medicines")
      .set("Authorization", `Bearer ${tokenFor(USER_A_ID)}`);

    expect(res.status).toBe(200);
    expect(findSpy).toHaveBeenCalledWith({ user: USER_A_ID });
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe("Napa");
  });

  it("rejects spoofed client-supplied user IDs in POST /api/medicines via strict schema", async () => {
    mockStandardUserRole();

    const res = await request(app)
      .post("/api/medicines")
      .set("Authorization", `Bearer ${tokenFor(USER_A_ID)}`)
      .send({
        user: USER_B_ID,
        name: "Aspirin",
        type: "tablet",
        dosage: [{ time: "morning", quantity: 1 }],
        pricePerStrip: 100,
        piecesPerStrip: 10,
      });

    expect(res.status).toBe(400);
  });

  it("always persists POST /api/medicines under req.userId", async () => {
    mockStandardUserRole();
    vi.spyOn(Medicine, "countDocuments").mockResolvedValue(0);
    const createSpy = vi.spyOn(Medicine, "create").mockImplementation(async (doc) => ({
      _id: "507f1f77bcf86cd799439077",
      ...doc,
    }));

    const res = await request(app)
      .post("/api/medicines")
      .set("Authorization", `Bearer ${tokenFor(USER_A_ID)}`)
      .send({
        name: "Vitamin D3",
        type: "tablet",
        dosage: [{ time: "morning", quantity: 1 }],
        pricePerStrip: 120,
        piecesPerStrip: 10,
        startDate: "2026-01-15",
      });

    expect(res.status).toBe(201);
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy.mock.calls[0][0].user).toBe(USER_A_ID);
  });

  it("returns 404 when User A tries to update User B's medicine", async () => {
    mockStandardUserRole();
    const findOneSpy = vi.spyOn(Medicine, "findOne").mockResolvedValue(null);

    const res = await request(app)
      .put(`/api/medicines/${OTHER_MEDICINE_ID}`)
      .set("Authorization", `Bearer ${tokenFor(USER_A_ID)}`)
      .send({
        name: "Hijacked Medicine",
        type: "tablet",
        dosage: [{ time: "morning", quantity: 1 }],
        pricePerStrip: 100,
        piecesPerStrip: 10,
        startDate: "2026-01-15",
      });

    expect(res.status).toBe(404);
    expect(findOneSpy).toHaveBeenCalledWith({
      _id: OTHER_MEDICINE_ID,
      user: USER_A_ID,
    });
  });

  it("returns 404 when User A tries to delete User B's medicine", async () => {
    mockStandardUserRole();
    const deleteSpy = vi
      .spyOn(Medicine, "findOneAndDelete")
      .mockResolvedValue(null);

    const res = await request(app)
      .delete(`/api/medicines/${OTHER_MEDICINE_ID}`)
      .set("Authorization", `Bearer ${tokenFor(USER_A_ID)}`);

    expect(res.status).toBe(404);
    expect(deleteSpy).toHaveBeenCalledWith({
      _id: OTHER_MEDICINE_ID,
      user: USER_A_ID,
    });
  });

  it("returns 400 when :id is not a valid MongoDB ObjectId", async () => {
    mockStandardUserRole();

    const res = await request(app)
      .delete("/api/medicines/not-a-valid-object-id")
      .set("Authorization", `Bearer ${tokenFor(USER_A_ID)}`);

    expect(res.status).toBe(400);
  });
});
