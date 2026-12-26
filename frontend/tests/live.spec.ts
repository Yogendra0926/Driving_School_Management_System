import { test, expect } from "@playwright/test";
import fs from "node:fs";
const pass =
  process.env.DEMO_PASSWORD ||
  fs
    .readFileSync("../.env", "utf8")
    .match(/^DEMO_PASSWORD=(.*)$/m)![1]
    .trim();
const base = "http://localhost:3000";
test("learner booking appears in another authenticated session", async ({
  browser,
}) => {
  test.setTimeout(60000);
  const [owner, student] = await Promise.all(
    ["owner", "student1"].map(async (name) => {
      const p = await browser.newPage();
      const r = await p.request.post(base + "/api/login", {
        data: { email: name + "@drivora.test", password: pass },
      });
      expect(r.ok()).toBeTruthy();
      return p;
    }),
  );
  await owner.goto(base + "/app/Schedule");
  await owner.getByText("Lesson history").click();
  await owner.getByPlaceholder("Filter records…").fill("Rahul Mehta");
  await expect(owner.getByText(/Live/)).toBeAttached();
  const start =
    new Date(Date.now() + 86400000 * 18).toISOString().slice(0, 10) + "T09:00";
  await student.goto(base + "/app");
  await student.getByText("Schedule lesson").click();
  await student.locator("[name=start]").fill(start);
  const booked = student.waitForResponse((r) =>
    r.url().endsWith("/action/book"),
  );
  await student.getByText("Confirm", { exact: true }).click();
  const response = await booked;
  expect(response.ok(), await response.text()).toBeTruthy();
  const id = (await response.json()).bookings[0];
  try {
    await expect(owner.locator("tbody")).toContainText(
      start.replace("T", " "),
      { timeout: 9000 },
    );
    await student.getByLabel("Close", { exact: true }).click();
    await student.getByText("Driving coach").click();
    await expect(student.getByRole("dialog")).toContainText("Reverse parking");
  } finally {
    const r = await student.request.post(base + "/api/action/lesson", {
      headers: { "Idempotency-Key": crypto.randomUUID() },
      data: { id, status: "Cancelled", reason: "End of browser check" },
    });
    expect(r.ok()).toBeTruthy();
    await owner.close();
    await student.close();
  }
});
