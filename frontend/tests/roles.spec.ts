import { test, expect } from "@playwright/test";
import fs from "node:fs";
const pass =
  process.env.DEMO_PASSWORD ||
  fs
    .readFileSync("../.env", "utf8")
    .match(/^DEMO_PASSWORD=(.*)$/m)![1]
    .trim();
const base = "http://localhost:3000";
test.setTimeout(100000);
test("public and role workspaces", async ({ browser }) => {
  const errors: string[] = [];
  for (const [i, login] of [
    "owner",
    "office1",
    "coach1",
    "student1",
    "parent1",
  ].entries()) {
    const width = [1440, 820, 390, 390, 1024][i];
    const p = await browser.newPage({ viewport: { width, height: 930 } });
    p.on("pageerror", (e) => {
      console.log(p.url(), e.message);
      errors.push(e.message);
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url() + " " + r.status());
    });
    await p.goto(base);
    await expect(p.getByText("Car Learner", { exact: true })).toBeVisible();
    await p.screenshot({ path: "../.local/landing" + width + ".png" });
    expect(
      await p.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await p.getByText("Log in").click();
    await p.locator("[name=email]").fill(login + "@drivora.test");
    await p.locator("[name=password]").fill(pass);
    await p.getByRole("button", { name: "Sign in" }).click();
    await expect(p.locator("h1")).toContainText("Hello", { timeout: 15000 });
    await p.reload();
    await expect(p.locator(".metric").first()).toBeVisible({ timeout: 10000 });
    await p.screenshot({ path: "../.local/" + login + ".png" });
    const links = await p
      .locator("aside a[aria-label]")
      .evaluateAll((es) => es.map((e) => e.getAttribute("href")!));
    for (const href of links) {
      await p.goto(base + href);
      await expect(p.locator("h1"), href).toBeVisible();
      await p.waitForTimeout(130);
      if (
        (await p.evaluate(() => document.documentElement.scrollWidth)) > width
      )
        errors.push(login + " overflow " + href);
    }
    await p.close();
  }
  expect(errors).toEqual([]);
});
