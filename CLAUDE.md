# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

Freshly scaffolded Playwright + TypeScript project (via `npm init playwright`), intended for E2E and API tests. The only test is the generated sample `tests/example.spec.ts`, which hits the public playwright.dev site. There is no app under test, no `baseURL`, no `.env` loading, and no npm scripts yet — everything runs through `npx playwright`. No linter or formatter is configured.

## Commands

```sh
npm ci                                    # install deps
npx playwright install --with-deps        # install browsers (needed once / in CI)
npx playwright test                       # run all tests on chromium, firefox, webkit
npx playwright test tests/example.spec.ts # run one file
npx playwright test -g "has title"        # run tests matching a title
npx playwright test --project=chromium    # run a single browser project
npx playwright test --ui                  # interactive UI mode
npx playwright test --debug               # step through with the inspector
npx playwright show-report                # open the last HTML report
npx tsc --noEmit                          # type-check (no tsconfig yet; Playwright transpiles TS itself)
```

## Configuration (`playwright.config.ts`)

- Tests live in `./tests`; files run `fullyParallel`.
- Three browser projects: chromium, firefox, webkit. Every test runs on all three unless filtered with `--project`. API-only tests (using the `request` fixture) don't need a browser, so consider a dedicated project for them rather than running them three times.
- Behavior differs when `CI` is set: `test.only` fails the run, 2 retries, 1 worker. Locally: no retries, default workers.
- Traces are collected only `on-first-retry`, so locally (0 retries) no trace is recorded; pass `--trace on` when debugging.
- Reporter is `html` → `playwright-report/`; raw artifacts go to `test-results/`. Both are gitignored.
- `baseURL`, `webServer`, and dotenv loading are present but commented out — enable them when a target app/API is introduced.

## CI

`.github/workflows/playwright.yml` runs on push/PR to `main`/`master`: `npm ci` → install browsers → `npx playwright test`, uploading `playwright-report/` as an artifact (30-day retention).

## Conventions
- - Target apps: UI https://www.saucedemo.com, API https://petstore.swagger.io/v2/ (Swagger Petstore). API request paths have no leading slash (e.g. 'pet', not '/pet') because baseURL ends with /v2/.
- Page Object Model: one class per page in /pages, locators as readonly fields
- Locators: prefer getByRole / getByTestId (data-test attribute); never XPath, no long CSS chains
- No waitForTimeout; rely on Playwright auto-waiting and web-first assertions
- Test data lives in /test-data/*.ts, never hard-coded in tests
- Test names: "should <expected behaviour> when <condition>"
- Tags in test titles: @smoke, @regression, @ui, @api
- Commit messages follow Conventional Commits (feat:, test:, fix:, chore:, docs:, ci:)

## Rules for the agent
- Before writing a UI test, open the page via Playwright MCP and check real locators
- After changes, run the affected tests and fix failures before finishing
- Never weaken or delete an assertion just to make a test pass - report it as a possible bug instead
- Explain what you changed and why in plain language
