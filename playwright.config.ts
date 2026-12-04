import { defineConfig, devices } from "@playwright/test";

const local = "http://localhost:4178/ai_windows/";
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  timeout: 35000,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    channel: "chromium",
    baseURL: process.env.LAB_URL || local,
    ignoreHTTPSErrors: process.env.LAB_IGNORE_HTTPS === "1",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: process.env.LAB_URL ? undefined : {
    command: "npm run preview -- --host localhost --port 4178 --strictPort --bypass-lock",
    url: local,
    reuseExistingServer: !process.env.CI,
  },
});
