// Smoke tests: every page loads without JavaScript errors, and the data-driven pages
// render data. Google Sheets is mocked with tests/fixtures so results don't depend on the live sheet.
// Set LIVE_DATA=1 to skip the mocks (used by the scheduled data-source check).
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const fixture = (name) => readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8");
const LIVE = process.env.LIVE_DATA === "1";

// Errors from scripts we don't maintain: vendored copies in www/ and third-party hosts.
// index.html loads saved Google Maps / reCAPTCHA chunks from www/ that throw on their own.
const THIRD_PARTY = /\/www\/|facebook|fbcdn|recaptcha|gstatic|googleapis|google-analytics|googletagmanager|maps\./i;

// Optional: CDN_MIRROR=path/to/bootstrap/dist serves Bootstrap locally when CDNs are unreachable.
const CDN_MIRROR = process.env.CDN_MIRROR;

test.beforeEach(async ({ page }) => {
	if (CDN_MIRROR) {
		await page.route(/cdn\.jsdelivr\.net\/npm\/bootstrap@[^/]+\/dist\/(.+)$/, (route) => {
			const file = route.request().url().match(/\/dist\/(.+)$/)[1];
			const type = file.endsWith(".css") ? "text/css" : "text/javascript";
			route.fulfill({ status: 200, contentType: type, body: readFileSync(`${CDN_MIRROR}/${file}`) });
		});
	}
	if (LIVE) return;
	await page.route(/docs\.google\.com\/spreadsheets\/.*\/gviz\//, (route) =>
		route.fulfill({ status: 200, contentType: "text/csv; charset=utf-8", body: fixture("vtlp.csv") }),
	);
	await page.route(/docs\.google\.com\/spreadsheets\/d\/e\/.*\/pubhtml/, (route) =>
		route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fixture("members.html") }),
	);
});

function collectErrors(page) {
	const errors = [];
	page.on("pageerror", (err) => {
		const where = `${err.stack || ""}`;
		if (!THIRD_PARTY.test(where)) errors.push(err.message);
	});
	return errors;
}

for (const path of ["index.html", "shdk.html", "speakathon.html", "member.html", "secret_santa.html"]) {
	test(`${path} loads without JavaScript errors`, async ({ page }) => {
		const errors = collectErrors(page);
		const response = await page.goto(path, { waitUntil: "load" });
		expect(response.status()).toBe(200);
		await expect(page).toHaveTitle(/.+/);
		await page.waitForTimeout(500);
		expect(errors, errors.join("\n")).toEqual([]);
	});
}

test("shdk.html lists regular meetings from the sheet", async ({ page }) => {
	const errors = collectErrors(page);
	await page.goto("shdk.html");
	const options = page.locator("#select-number option");
	await expect(options.first()).toBeAttached({ timeout: 15_000 });
	if (!LIVE) {
		await expect(options).toHaveCount(2); // 301 and 303; 302 is a Speakathon
		await expect(page.locator("#select-number")).not.toContainText("Speakathon");
	}
	expect(errors, errors.join("\n")).toEqual([]);
});

test("speakathon.html lists only Speakathon meetings", async ({ page }) => {
	await page.goto("speakathon.html");
	const options = page.locator("#select-number option");
	if (LIVE) {
		await expect(page.locator("#load-status")).toContainText(/Đã tải|Không tìm thấy/, { timeout: 15_000 });
		return;
	}
	await expect(options).toHaveCount(1, { timeout: 15_000 });
	await expect(options.first()).toContainText("Speakathon");
});

test("member.html shows the table only after a valid Member ID", async ({ page }) => {
	test.skip(LIVE, "uses fixture member IDs");
	await page.goto("member.html");
	await expect(page.locator("#data-rows tr")).toHaveCount(2);
	await expect(page.locator("#content")).toBeHidden();

	await page.fill("#member-id", "WRONG");
	await page.click("text=Submit");
	await expect(page.locator("#error-message")).not.toBeEmpty();

	await page.fill("#member-id", "TEST001");
	await page.click("text=Submit");
	await expect(page.locator("#content")).toBeVisible();
});
