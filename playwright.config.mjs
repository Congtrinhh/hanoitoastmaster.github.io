import { defineConfig } from "@playwright/test";

// BASE_URL set  -> test that site (used after deploy against the live GitHub Pages URL).
// BASE_URL unset -> start the local static server and test the working copy.
// Trailing slash matters: pages are opened with relative paths so a sub-path site (user.github.io/repo/) works.
const baseURL = (process.env.BASE_URL || "http://localhost:4173").replace(/\/?$/, "/");

export default defineConfig({
	testDir: "tests/e2e",
	timeout: 30_000,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL,
		trace: "retain-on-failure",
		launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
	},
	webServer: process.env.BASE_URL
		? undefined
		: { command: "node tests/server.mjs 4173", url: baseURL, reuseExistingServer: !process.env.CI },
});
