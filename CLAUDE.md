# Hanoi Toastmasters website

Static site (plain HTML, CSS, JavaScript — no build step, no framework) deployed to GitHub Pages
by `.github/workflows/jekyll-gh-pages.yml` on every push to `main`. UI text is Vietnamese.

## Pages and files
- `index.html` — landing page (very large, saved from a template; edit surgically, never reformat it).
- `shdk.html`, `speakathon.html` — printable meeting-agenda forms. Shared logic lives in
  `meeting-form.js`; data comes from Google Sheets through `vtlp.js`.
- `member.html` — member lookup, reads a published Google Sheet.
- `secret_santa.html` — standalone page.
- `www/` — vendored third-party assets (jQuery, Bootstrap, fonts, saved resources). Do not edit.

## Rules
- Keep it dependency-free in the browser: no bundler, no npm packages shipped to the site.
  `package.json` exists only for tests.
- Match existing style: tabs in `vtlp.js` / `meeting-form.js`, double quotes, Vietnamese comments.
- Escape any spreadsheet data before inserting it into HTML (see `escapeHtml` in `meeting-form.js`).
- Never commit secrets, API keys or personal member data into the repo.
- Print layout matters for `shdk.html` / `speakathon.html`: check `@media print` rules when changing them.
- Work on a branch and open a pull request; never push to `main` directly.

## Verify before you finish
1. `npm test` — unit tests for the pure functions in `vtlp.js` (Node built-in test runner).
2. `npm run test:e2e` — Playwright smoke tests: every page loads without JavaScript errors.
   Google Sheets calls are mocked with `tests/fixtures/`.
3. When you add logic to `vtlp.js` or `meeting-form.js`, add or update a test for it.
