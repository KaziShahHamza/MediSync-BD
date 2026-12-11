// client/e2e/helpers/mockApi.js

// Intercepts MediSync API calls in Playwright E2E tests with deterministic fixtures.
// Supports both unauthenticated and authenticated flows without requiring a live database.

export const MOCK_USER = {
  _id: "507f1f77bcf86cd799439011",
  name: "Amina Rahman",
  username: "amina",
  email: "amina@example.com",
  role: "user",
  hasPassword: true,
  googleLinked: false,
};

export const MOCK_PROFILE = {
  fullName: "Amina Rahman",
  dob: "1996-05-14",
  gender: "Female",
  bloodGroup: "O+",
  phone: "01711000101",
  height: { feet: 5, inches: 5 },
  allergies: "Penicillin",
  chronicIllnesses: ["Migraine"],
  surgeries: "Appendectomy (2018)",
  emergencyContacts: [
    {
      name: "Tariq Rahman",
      relation: "Brother",
      phone: "01812000202",
    },
  ],
};

export const MOCK_MEDICINES = [
  {
    _id: "507f1f77bcf86cd799439051",
    name: "Napa Extend",
    type: "tablet",
    pricingType: "strip",
    dosage: [
      { time: "morning", quantity: 1 },
      { time: "night", quantity: 1 },
    ],
    pricePerStrip: 25,
    piecesPerStrip: 10,
    startDate: "2026-01-10T00:00:00.000Z",
    isActive: true,
  },
];

export const MOCK_HEALTH_LOGS = [
  {
    _id: "507f1f77bcf86cd799439061",
    type: "blood_pressure",
    value: { systolic: 118, diastolic: 76 },
    createdAt: "2026-03-01T10:00:00.000Z",
  },
  {
    _id: "507f1f77bcf86cd799439062",
    type: "weight",
    value: 62,
    createdAt: "2026-03-01T10:00:00.000Z",
  },
];

export const MOCK_EXPORT_REPORT = {
  generatedAt: "2026-03-10T10:00:00.000Z",
  patient: {
    name: MOCK_PROFILE.fullName,
    dob: MOCK_PROFILE.dob,
    gender: MOCK_PROFILE.gender,
    bloodGroup: MOCK_PROFILE.bloodGroup,
    phone: MOCK_PROFILE.phone,
    height: MOCK_PROFILE.height,
    allergies: MOCK_PROFILE.allergies,
    chronicIllnesses: MOCK_PROFILE.chronicIllnesses,
    surgeries: MOCK_PROFILE.surgeries,
    emergencyContact: MOCK_PROFILE.emergencyContact,
  },
  vitals: {
    latestWeightKg: 62,
    bmi: 22.7,
    bmiCategory: "Healthy weight",
    bloodPressure: { systolic: 118, diastolic: 76 },
    bloodSugar: 5.2,
    pulse: 72,
  },
  medicines: MOCK_MEDICINES,
};

// Registers route handlers for all /api/* requests made by the React SPA.
export async function setupApiMocks(page, { authenticated = false } = {}) {
  let isAuthed = authenticated;

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const { pathname } = url;
    const method = route.request().method();

    if (pathname === "/api/auth/me") {
      if (!isAuthed) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Unauthorized" }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: MOCK_USER }),
      });
    }

    if (pathname === "/api/auth/login" && method === "POST") {
      isAuthed = true;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: MOCK_USER, token: "mock-jwt-token" }),
      });
    }

    if (pathname === "/api/auth/demo-personas") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ personas: [] }),
      });
    }

    if (pathname === "/api/profile") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ profile: MOCK_PROFILE, user: MOCK_USER }),
      });
    }

    if (pathname === "/api/medicines") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_MEDICINES),
      });
    }

    if (pathname === "/api/health") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_HEALTH_LOGS),
      });
    }

    if (pathname === "/api/dashboard") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: MOCK_USER,
          profile: MOCK_PROFILE,
          medicines: MOCK_MEDICINES,
          healthLogs: MOCK_HEALTH_LOGS,
          doctors: [],
          prescriptions: [],
          reports: [],
        }),
      });
    }

    if (pathname === "/api/export/health-report") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_EXPORT_REPORT),
      });
    }

    if (
      pathname.startsWith("/api/doctors") ||
      pathname.startsWith("/api/prescriptions") ||
      pathname.startsWith("/api/reports")
    ) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    }

    if (pathname.startsWith("/api/lifestyle")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ latest: null, history: [] }),
      });
    }

    if (pathname.startsWith("/api/ai")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ chats: [], quota: { remaining: 5, limit: 5 } }),
      });
    }

    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({}),
    });
  });
}
