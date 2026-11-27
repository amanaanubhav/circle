import { defineConfig } from "@playwright/test";
import { testEnv } from "./tests/e2e/test-env";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  workers: 1,
  use: { baseURL, channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: "pnpm build && pnpm start -p 3100 -H 127.0.0.1",
    url: `${baseURL}/api/health`,
    env: testEnv,
    timeout: 300_000,
  },
});
