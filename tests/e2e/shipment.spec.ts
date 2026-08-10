import { test, expect } from "@playwright/test";

const adminUser = {
  email: "u.akpoguma@oakleigh-cold.co.uk",
  password: "prototype",
};

test("create, edit, delete shipment", async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/login`);
  await page.locator("#login-email").fill(adminUser.email);
  await page.locator("#login-pw").fill(adminUser.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/shipments/, { timeout: 10000 });

  const id = "SH-" + (1000 + Math.floor(Math.random() * 9000));
  // Ensure there's an unassigned device by injecting one into the app's in-memory db
  await page.evaluate(async () => {
    // @ts-ignore - dynamic import from Vite dev server
    const mod = await import("/src/api/coldlineApi.ts");
    const exists = mod.db.devices.find((d) => d.id === "pi-edge-e2e");
    if (!exists) {
      mod.db.devices.push({
        id: "pi-edge-e2e",
        fw: "v1.4.2",
        batt: 100,
        online: true,
      });
    }
  });
  await page.getByRole("link", { name: "Shipments" }).click();
  await page.waitForURL(/\/shipments/, { timeout: 10000 });
  await page.waitForSelector("text=New shipment", { timeout: 15000 });
  await page.getByRole("button", { name: "New shipment" }).click();
  await page.getByLabel("Shipment reference").fill(id);
  await page.getByLabel("Origin").fill("Sheffield");
  await page.getByLabel("Destination").fill("Manchester");
  await page.getByRole("button", { name: "Create shipment" }).click();

  // expect detail page or row exists, then go back to list to edit
  await expect(page).toHaveURL(new RegExp(`/shipments/${id}`));
  await page.goto(`${baseURL}/shipments`);
  await page.waitForSelector(`text=${id}`, { timeout: 10000 });
  const row = page.locator("tr", { hasText: id });
  await row.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Destination").fill("Leeds");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForTimeout(300);

  // Back to list and delete
  await page.goto(`${baseURL}/shipments`);
  await expect(page.getByText(id)).toBeVisible();
  const row2 = page.locator("tr", { hasText: id });
  await row2.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete shipment" }).click();
  await expect(page.getByText(id)).toHaveCount(0);
});
