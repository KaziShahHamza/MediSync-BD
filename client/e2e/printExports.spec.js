// client/e2e/printExports.spec.js

// Playwright E2E tests for A4 print/PDF export workspaces.
// Verifies Health Report and Emergency Card render print sheets without navbar/footer chrome.

import { expect, test } from "@playwright/test";
import { setupApiMocks } from "./helpers/mockApi.js";

test.describe("A4 print export workspaces", () => {
  test("renders 1-Page A4 Clinical Health Report without global navbar/footer", async ({
    page,
  }) => {
    await setupApiMocks(page, { authenticated: true });

    await page.goto("/export/health-report");

    await expect(
      page.getByRole("heading", { name: /1-Page A4 Clinical Health Report/i }),
    ).toBeVisible();
    await expect(page.getByText("Amina Rahman")).toBeVisible();
    await expect(page.getByText("Napa Extend")).toBeVisible();
    await expect(page).toHaveTitle(/^MediSync-Health-Report-/);

    // Dedicated print workspaces hide global navigation and expose the Print toolbar button.
    await expect(page.locator("nav")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Print \/ Save as PDF/i }),
    ).toBeVisible();
  });

  test("renders Printable Emergency Medical Card (A4) without global navbar/footer", async ({
    page,
  }) => {
    await setupApiMocks(page, { authenticated: true });

    await page.goto("/export/emergency-card");

    await expect(
      page.getByRole("heading", {
        name: /Printable Emergency Medical Card \(A4\)/i,
      }),
    ).toBeVisible();
    await expect(page.getByText("Amina Rahman").first()).toBeVisible();
    await expect(page.getByText("Tariq Rahman").first()).toBeVisible();
    await expect(page).toHaveTitle(/^MediSync-Emergency-Card-/);

    await expect(page.locator("nav")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Print \/ Save as PDF/i }),
    ).toBeVisible();
  });
});
