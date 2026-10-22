// Smoke test of the built app: it loads, is installable (manifest + service worker), and the passcode lock works.
// The backend is faked here, so no real passcode is needed in CI.
import { expect, test } from "@playwright/test";

const FN = "https://sldfjyrpopypzbmhvbkq.supabase.co/functions/v1/hq-push";
const STATUS = { vapid_public: "BAAA", devices: 0, last_push: null, push_error: null };

test("lock screen, then home with project tiles and the test-push button", async ({ page }) => {
  await page.route(FN, (route) => {
    const ok = route.request().headers()["x-passcode"] === "letmein";
    return route.fulfill({ status: ok ? 200 : 401, contentType: "application/json", body: JSON.stringify(ok ? STATUS : { error: "wrong passcode" }) });
  });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Mission HQ" })).toBeVisible();

  await page.getByPlaceholder("Passcode").fill("nope");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong passcode.");

  await page.getByPlaceholder("Passcode").fill("letmein");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("heading", { name: "The Watcher" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Housing" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send test push" })).toBeVisible();

  // stays unlocked after a reload (passcode kept in this browser only)
  await page.reload();
  await expect(page.getByRole("button", { name: "Send test push" })).toBeVisible();
});

test("installable: manifest, icons and an active service worker", async ({ page, request }) => {
  await page.goto("./");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const res = await request.get(href!);
  expect(res.ok()).toBeTruthy();
  const m = await res.json();
  expect(m.name).toBe("Mission HQ");
  expect(m.display).toBe("standalone");
  expect(m.icons.some((i: { sizes: string }) => i.sizes === "512x512")).toBeTruthy();
  for (const i of m.icons) expect((await request.get(new URL(i.src, new URL(href!, page.url())).href)).ok()).toBeTruthy();

  const active = await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state);
  expect(active).toBe("activated");
});

test("offline: the app shell still opens", async ({ page, context }) => {
  await page.goto("./");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // now controlled by the service worker, which caches the built files
  await expect(page.getByRole("heading", { name: "Mission HQ" })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Mission HQ" })).toBeVisible();
  await context.setOffline(false);
});
