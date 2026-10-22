import { defineConfig, devices } from "@playwright/test";

// Runs against the production build (vite preview), on a phone-sized Chrome.
export default defineConfig({
  testDir: "tests/e2e",
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173/mission-hq/", trace: "retain-on-failure" },
  projects: [{ name: "android-chrome", use: { ...devices["Pixel 7"] } }],
  webServer: { command: "npm run preview", url: "http://localhost:4173/mission-hq/", reuseExistingServer: !process.env.CI },
});
