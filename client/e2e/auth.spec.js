// client/e2e/auth.spec.js

// Playwright E2E tests for route protection, login validation, and login redirection.
// Verifies unauthenticated users are redirected and valid logins reach the dashboard.

import { expect, test } from "@playwright/test";
import { setupApiMocks } from "./helpers/mockApi.js";

test.describe("Authentication E2E flows", () => {
  test("redirects unauthenticated visits to /dashboard back to /login", async ({
    page,
  }) => {
    await setupApiMocks(page, { authenticated: false });

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: /Welcome Back/i }),
    ).toBeVisible();
  });

  test("logs in with valid credentials and navigates to /dashboard", async ({
    page,
  }) => {
    await setupApiMocks(page, { authenticated: false });

    await page.goto("/login");
    await page.locator('input[name="identifier"]').fill("amina@example.com");
    await page.locator('input[name="password"]').fill("Password123!");
    await page.getByRole("button", { name: /^Login$/i }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
