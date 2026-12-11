// client/e2e/coreHealthFlows.spec.js

// Playwright E2E tests for core authenticated health management pages.
// Verifies dashboard, medicines tracker, and health log pages render user data.

import { expect, test } from "@playwright/test";
import { setupApiMocks } from "./helpers/mockApi.js";

test.describe("Core health management flows", () => {
  test("renders medicines list on /medicines for an authenticated user", async ({
    page,
  }) => {
    await setupApiMocks(page, { authenticated: true });

    await page.goto("/medicines");
    await expect(page).toHaveURL(/\/medicines$/);
    await expect(page.getByText("Napa Extend")).toBeVisible();
  });

  test("renders health metrics page on /health for an authenticated user", async ({
    page,
  }) => {
    await setupApiMocks(page, { authenticated: true });

    await page.goto("/health");
    await expect(page).toHaveURL(/\/health$/);
    await expect(
      page.getByRole("heading", { name: /Blood Pressure/i }).first(),
    ).toBeVisible();
  });
});
