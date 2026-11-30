import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": path.join(root, "src") } },
  // unit tests only; the browser tests in e2e/ are run by Playwright (npm run e2e)
  test: { include: ["src/**/*.test.ts"] },
});
