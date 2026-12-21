# AI coding workflow — idea to production

```
Idea (issue) → Claude implements on a branch → CI tests + Claude review → you merge
            → GitHub Pages deploys → live-site check → issue + rollback if broken
```

Humans own three gates: **what to build** (the issue), **merge** (the PR), and **production approval** (optional, Level 4).
Everything else is automated. Adopt one level at a time; each level works on its own.

| Level | What you get | Files | Manual setup |
|---|---|---|---|
| 1 Basic | Claude Code on your machine follows project rules and can't break vendored files or push to `main` | `CLAUDE.md`, `.claude/settings.json`, `.claude/hooks/*`, `.claude/skills/new-feature/` | Install Claude Code; run `chmod +x .claude/hooks/*.sh` (needs `jq`) |
| 2 Quality gate | Every PR runs unit + browser smoke tests | `tests/`, `package.json`, `playwright.config.mjs`, `.github/workflows/ci.yml` | Branch protection (below) |
| 3 Claude in GitHub | `@claude` in issues/PRs; automatic Claude review on each PR; structured feature issues | `.github/workflows/claude.yml`, `claude-review.yml`, `.github/ISSUE_TEMPLATE/feature.yml` | Install the Claude GitHub App + add a secret |
| 4 Safe production | Live-site test after every deploy and weekly; issue on failure; optional manual approval before deploy | `.github/workflows/prod-check.yml` | Environment protection (below) |
| 5 Advanced | Label an issue `claude-implement` → Claude builds it, runs tests, opens a PR | label trigger in `claude.yml` | Create the `claude-implement` label |

## Level 1 — local
1. Install Claude Code and open it in the repo: `claude`.
2. Ask: `/new-feature <your idea>` — the skill walks through intent → plan → branch → tests → PR.
3. The hooks block edits to `www/` and the deploy workflow, force-pushes, pushes to `main`, and `rm -rf`.
   Test a hook: ask Claude to "edit www/home.js" — it should be refused.

## Level 2 — CI
- Run locally: `npm ci`, `npm test`, `npx playwright install chromium`, `npm run test:e2e`.
- Google Sheets is mocked with `tests/fixtures/`, so tests are stable. Update the fixtures if the sheet layout changes.
- Errors thrown by files in `www/` are ignored (vendored Google Maps / reCAPTCHA copies throw on their own).
- **Branch protection** — Settings → Branches → Add rule for `main`:
  - Require a pull request before merging (set required approvals to 0 if you are the only maintainer).
  - Require status checks to pass → select **test**.

## Level 3 — Claude on GitHub
1. In Claude Code run `/install-github-app` (or install https://github.com/apps/claude manually).
2. Add a repository secret: `ANTHROPIC_API_KEY` (Claude Console) **or** `CLAUDE_CODE_OAUTH_TOKEN`
   (`claude setup-token`, uses your Pro/Max subscription — then edit the `anthropic_api_key` line in both workflows).
3. Try it: open an issue with the **Feature idea** template, then comment `@claude implement this`.
- Costs: each run uses GitHub Actions minutes and Claude usage. `--max-turns` and `timeout-minutes` cap a run.

## Level 4 — production
- `prod-check.yml` runs after each successful Pages deploy and every Monday, against the live site with **live** sheet data.
  It catches both bad deploys and changes to the Google Sheet layout. On failure it opens an issue.
- Optional approval gate: Settings → Environments → `github-pages` → **Required reviewers** → add yourself.
  Each deploy then waits for your click. (Don't enable "Prevent self-review" if you're the only reviewer.)
- Optional: set a repository variable `SITE_URL` if you use a custom domain; otherwise the Pages URL is looked up automatically.

### Rollback
```
git checkout main && git pull
git revert -m 1 <merge-commit-sha>    # or: git revert <sha> for a non-merge commit
git push                               # (via a PR if branch protection is on)
```
The deploy workflow republishes the previous version automatically.

## Level 5 — issue to PR
1. Create a label named `claude-implement`.
2. Write a Feature idea issue with clear acceptance criteria → add the label.
3. Claude creates a `claude/…` branch, implements, runs `npm test` / `npm run test:e2e`, and links a PR.
4. CI + Claude review run on that PR; you review and merge; Level 4 checks production.

## Measure it
Track monthly: deploys per month, time from issue to merge, % of deploys that needed a revert,
time from failed prod-check to fix. These are the DORA delivery metrics in small-team form.
