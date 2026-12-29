import { defineConfig } from "@trigger.dev/sdk";
import { playwright } from "@trigger.dev/build/extensions/playwright";

// Runtime credentials and endpoint configuration are managed in Trigger.dev's
// environment settings. Never sync workstation .env files during deployment.
export default defineConfig({
  project: "proj_saqtxqdgvbvazuqkwkdj",
  dirs: ["./src/trigger"],
  maxDuration: 1800,
  build: {
    extensions: [
      playwright({ browsers: ["chromium"] }),
    ],
    external: ["playwright", "playwright-core", "better-sqlite3"],
  },
});
