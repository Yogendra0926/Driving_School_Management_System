import { test, expect } from "@playwright/test";
import fs from "node:fs";
test("new student purchases a course and recovers access", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const email = "learner" + Date.now() + "@example.test";
  const phone = "9" + String(Date.now()).slice(-9);
  const fill = async (values) => {
    for (const [field, value] of Object.entries(values))
      await page.locator("[name=" + field + "]").fill(String(value));
  };
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/register");
  await fill({
    name: "Test Person",
    email,
    dob: "2000-01-01",
    phone,
    address: "Sample street Pune",
    emergencyName: "Contact",
    emergency: "8888888888",
  });
  await click("Continue");
  await fill({
    password: "new-test-password",
    confirm: "new-test-password",
    pickup: "Baner",
  });
  await click("Register");
  await expect(
    page.getByRole("heading", { name: "Courses", exact: true }),
  ).toBeVisible();
  await page
    .locator("article")
    .filter({ hasText: "Car + Licence" })
    .getByText("Buy Course")
    .click();
  await page.getByLabel("Payment plan").selectOption("half");
  await page.getByLabel("Payment method").selectOption("Local demo");
  await click("Confirm demo payment");
  await expect(
    page.getByText("Enrollment confirmed", { exact: true }),
  ).toBeVisible();
  await click("Close");
  await expect(page.getByText(/20 practical lessons available/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  const pdf = await page.getByText("Download invoice").getAttribute("href");
  expect((await page.request.get(pdf!)).headers()["content-type"]).toBe(
    "application/pdf",
  );
  await page.getByText("Find a lesson").click();
  await expect(page.getByText(/Available practical lessons/)).toBeVisible();
  const me = (await (await page.request.get("/api/state")).json()).me;
  await page.goto("/login");
  await page.getByText("Forgot password?").click();
  await expect(page.getByRole("heading",{name:"Forgot password?"})).toBeVisible()
  await fill({ email });
  await click("Request reset code");
  await expect(page.getByText(/Email delivery is off/)).toBeVisible();
  const owner = await browser.newContext({ baseURL: "http://127.0.0.1:8137" });
  const pass =
    process.env.DEMO_PASSWORD ||
    fs
      .readFileSync("../.env", "utf8")
      .match(/^DEMO_PASSWORD=(.*)$/m)![1]
      .trim();
  expect(
    (
      await owner.request.post("/api/login", {
        data: { email: "owner@drivora.test", password: pass },
      })
    ).ok(),
  ).toBeTruthy();
  const code = (
    await (await owner.request.post("/api/recovery-code/" + me.id)).json()
  ).code;
  await fill({
    code,
    password: "after-test-recovery",
    confirm: "after-test-recovery",
  });
  await click("Reset password");
  await expect(page.getByRole("status")).toContainText("Password changed");
  await fill({ email, password: "after-test-recovery" });
  await click("Sign in");
  await expect(page.locator("h1")).toContainText("Hello");
  await owner.close();
  expect(errors).toEqual([]);
});

test("office verifies a student-selected course before credits appear", async ({
  page,
  browser,
}) => {
  const stamp = Date.now(),
    name = "Office test " + stamp;
  const user = await page.request.post("/api/register", {
    data: {
      name,
      email: stamp + "@example.test",
      phone: "9" + String(stamp).slice(-9),
      dob: "2000-03-17",
      address: "Sample Pune address",
      emergency: "8888888888",
      emergencyName: "Family",
      vehicleType: "Scooter",
      licence: "None",
      timing: "Morning",
      password: "student-test-only",
    },
  });
  expect(user.ok()).toBeTruthy();
  await page.goto("/app/Courses");
  await page
    .locator("article")
    .filter({ hasText: "Two-Wheeler" })
    .getByText("Buy Course")
    .click();
  await page.getByLabel("Payment method").selectOption("UPI");
  await page.getByText("Request enrollment").click();
  await expect(page.getByText(/PAYMENT PENDING/)).toBeVisible();
  const office = await browser.newPage({ baseURL: "http://127.0.0.1:8137" });
  const pass =
    process.env.DEMO_PASSWORD ||
    fs
      .readFileSync("../.env", "utf8")
      .match(/^DEMO_PASSWORD=(.*)$/m)![1]
      .trim();
  expect(
    (
      await office.request.post("/api/login", {
        data: { email: "office1@drivora.test", password: pass },
      })
    ).ok(),
  ).toBeTruthy();
  await office.goto("/app/Finance");
  await office
    .locator("tr")
    .filter({ hasText: name })
    .getByText("Confirm payment")
    .click();
  await office.locator("[name=reference]").fill("UPI-TEST-" + stamp);
  await office.getByText("Record payment & enrol").click();
  await expect(page.getByText(/10 practical lessons available/)).toBeVisible({
    timeout: 10000,
  });
  await office.close();
});
