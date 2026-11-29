# Food Label Maker: Playwright UI tests (free demo account)

Playwright + TypeScript, page objects, serial run against the live free-demo account.

## Setup
```powershell
npm install
npx playwright install chromium
copy .env.example .env   # then edit .env with your own test account
```
`.env` is git-ignored. Credentials are read only from `FLM_EMAIL` / `FLM_PASSWORD`. In GitHub Actions add them as repository secrets with the same names.

## Run
```powershell
npm test            # headless; HTML report in playwright-report/
npm run test:headed # watch it run
npm run report      # open the last HTML report
```
CI: Actions tab → "e2e (manual)" → Run workflow. It is `workflow_dispatch` only (no schedule, no push or PR runs), runs headless, and uploads the HTML report always and traces/screenshots on failure.

## Scenarios
| # | Scenario | Where |
|---|---|---|
| 1 | Log in | `tests/auth.setup.ts` (saves a session to `.auth/`, no password stored) |
| 2 | Get a test recipe | `fixtures/testRecipe.ts` |
| 3 | Add 3 allergen ingredients, check quantity | `tests/free-demo-recipe.spec.ts` test 1 |
| 4 | Popup text at 3 ingredients, absent at 1 and 2 | test 1 |
| 5 | Close popup; user can still add/edit; never clicks Subscribe | test 2 |
| 6 | Clean up added ingredients | fixture teardown (runs even if a test fails) |
| 7 | Allergens tab | **not done** |

## Design decisions: free-account limits
- **Recipe limit and no delete.** The account allows 2 recipes and cannot delete them. The suite uses one dedicated recipe (`QA Automation Recipe`), created on the first run only and reused afterwards. It does not use the provided sample recipe, which already has 9+ ingredients, so "no popup at 1 or 2 ingredients" could not be checked on it, and editing it would break other users' expectations.
- **Re-runnable.** The fixture empties the recipe before each test and again after it (also on failure), so every run starts from zero ingredients. Tests run serially (`workers: 1`) because they share that recipe.
- **Stable locators, no fixed waits.** Placeholders, roles, and the app's own cell classes (`td.amount-cell`, `td.ingredient-column`, `.actions-cell`); web-first `expect` assertions and `networkidle` instead of `waitForTimeout`.
- **Secrets.** Only environment variables; `.env` and `.auth/` are git-ignored; traces are kept only on failure. Review a trace before sharing it, because a trace can record typed values.
- **Subscribe is never clicked.** The popup is closed with "Continue Demo Recipe".

## Status
Login passes. Across six real runs each failure was a defect in my own locators, found in the trace and fixed:
1. the empty "Add Ingredient" row shares its placeholder with every filled row (use `tr.special-row`);
2. the suggestion list opens only on key presses (`pressSequentially`, then wait for a visible option);
3. suggestions have a code prefix and trailing whitespace, so `^`/`$` anchors fail (`/Nuts, almonds\s*$/`);
4. the popup is `role=dialog name="Subscription modal"`, not a heading.

The fix for (4) has **not been re-run**, so scenarios 2 to 6 are unverified. Run `npm test` and keep the report from a passing run. The account has no recipe slot left for a new recipe, so the suite reuses "QA Automation Recipe".

## What I'd add with more time
- Scenario 7: Allergens map check (Wheat, Milk, Almond), plus a test that fails on Part 0 Bug 1 (Almond/Salmon search) so it documents the defect.
- A test that the popup is absent on a 2-ingredient recipe after reload (persistence).
- API-level setup/teardown to make cleanup faster and independent of the UI.
- Data-driven checks of label allergen text per market against a golden file.
