import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "./e2e", use: { baseURL: "http://localhost:3000" }, projects: [{ name: "desktop" }, { name: "mobile", use: { viewport: { width: 375, height: 812 } } }] });
