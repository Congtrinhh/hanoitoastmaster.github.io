---
name: new-feature
description: Take a feature idea for this website from intent to an open pull request - plan, implement, test, open PR. Use when asked to build or change a feature.
---

# New feature workflow

Follow these steps in order. Stop and ask if the request is ambiguous.

1. **Intent** — Restate the goal, the pages affected and the acceptance criteria in 3–6 bullets.
   If a GitHub issue exists, use its "Done when" list.
2. **Plan** — List the files you will change and why. Prefer the smallest change.
   Never touch `www/` (vendored) or `.github/workflows/jekyll-gh-pages.yml` (deploy).
3. **Branch** — `git checkout -b feature/<short-name>` from an up-to-date `main`.
4. **Implement** — Follow `CLAUDE.md`. Escape sheet data before inserting into HTML.
5. **Test**
   - Add or update unit tests in `tests/unit/` for logic in `vtlp.js` / `meeting-form.js`.
   - Add a Playwright check in `tests/e2e/` for each acceptance criterion that a browser can verify.
   - Run `npm test` and `npm run test:e2e`; fix until both pass.
6. **Pull request** — Push the branch and open a PR whose description has: goal, what changed,
   how it was tested, screenshots for visual changes, and anything the reviewer should check by hand
   (for print layout: print preview of shdk.html).
7. Do not merge. A human merges after CI and review pass.
