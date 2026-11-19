// Requires: backend running with DEMO_MODE=true on :8000 and `npm run build && npm start` on :3000.
import { expect, test } from "@playwright/test";

test("first-time user: budget → purpose → results → build detail → sources", async ({ page }) => {
  await page.goto("/build");
  await page.getByLabel("Budget (BDT)").fill("100000");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: /Gaming/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Generate My PC Build" }).click();
  await expect(page.getByRole("heading", { name: "Your recommended builds" })).toBeVisible();
  await page.getByRole("link", { name: "View Full Build" }).first().click();
  await expect(page.getByText(/Price recorded on/).first()).toBeVisible();
  await page.getByText("Why this component?").first().click();
});

test("invalid budget is rejected inline", async ({ page }) => {
  await page.goto("/build");
  await page.getByLabel("Budget (BDT)").fill("abc");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
});

test("catalog shows data & references", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("link").filter({ hasText: "Ryzen" }).first().click();
  await expect(page.getByRole("heading", { name: /Data & References/ })).toBeVisible();
});
