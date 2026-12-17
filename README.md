# Playwright E2E & API Tests

[![Playwright Tests](https://github.com/Coastpalm/playwright-e2e-api-tests/actions/workflows/playwright.yml/badge.svg)](https://github.com/Coastpalm/playwright-e2e-api-tests/actions/workflows/playwright.yml)
[![Test report](https://img.shields.io/badge/report-GitHub%20Pages-blue)](https://coastpalm.github.io/playwright-e2e-api-tests/)

UI, API and end-to-end test automation with **Playwright + TypeScript**, built with an AI-assisted workflow (Claude Code + Playwright Test Agents) and reviewed by me at every step.

**Live test report:** https://coastpalm.github.io/playwright-e2e-api-tests/ (updated on every push to `main`)

## What is covered

| Suite | Target | Test cases | Runs in CI |
| --- | --- | --- | --- |
| UI: login & session | [Sauce Demo](https://www.saucedemo.com) | 29 | Chromium, Firefox, WebKit |
| E2E: purchase flow | Sauce Demo | 22 | Chromium, Firefox, WebKit |
| API: pet, store, user | [Swagger Petstore](https://petstore.swagger.io) | 20 | API project (no browser) |

**176 test runs per pipeline**, 0 flaky. Every test is linked to its test plan (`specs/*.md`) through an annotation, e.g. `test-plan: e2e-3.2.1`.

- **UI:** valid and invalid login, locked and special users, letter case, whitespace, unsafe input (a script tag, a SQL-like string, a 500-character string), error messages, logout and access to protected pages.
- **E2E:** buying one and several items, cart badge, removing items, Continue Shopping, Cancel on each checkout step, checkout form validation, and price checks: Item total = sum of prices, Tax = 8% rounded to the cent, Total = Item total + Tax. Expected amounts are computed from test data, never typed in.
- **API:** CRUD for pets, orders and users, contract checks of response bodies, negative cases (missing resources, malformed body, wrong types), guaranteed cleanup of created data.

## Bugs found

Known bugs are kept as tests with `test.fail()` and an `issue` annotation: the test asserts the **correct** behaviour, the pipeline stays green, the bug stays visible in the report, and the test will flag itself once the bug is fixed.

**Sauce Demo**

1. **Item total shows a floating-point artifact:** a cart of 29.99 + 9.99 + 7.99 + 49.99 shows `Item total: $97.96000000000001` to the customer.
2. **Enter in the checkout form cancels the checkout:** Cancel is the first submit button in the form, so pressing Enter sends the user back to the cart and the entered data is lost.
3. **Whitespace-only values are accepted** in First Name, Last Name and Postal Code (verified manually for each field).
4. **Race condition, input lost after page load:** the header menu (react-burger-menu) blurs the focused element a few ms after each page renders. Text typed into the first field in that window disappears. Found with Playwright trace; it caused random WebKit failures until handled in the page object.
5. No `maxlength` on login fields; a console error on every page.

**Swagger Petstore**

1. Malformed JSON body returns **500** instead of a 4xx (spec says 405).
2. Non-numeric pet id returns **500** instead of a 4xx.
3. A pet without the required `name` and `photoUrls` is **accepted** and created.
4. Create returns **200** instead of 201; no validation of `status` values.
5. Inconsistent error bodies: `Order not found` with `code: 1` on GET, but `Order Not Found` with `code: 404` on DELETE; a missing user returns HTTP 404 with `code: 1`.
6. `POST /user` returns `{ code, type, message: "<id>" }` instead of the created user; the 415 error body is XML.

## How I used AI

I built this project with **Claude Code** and the **Playwright Test Agents** (`planner`, `generator`, `healer`) to show how I work with AI tools as a QA engineer: the AI does the typing, I own the decisions and the review.

**Workflow for each suite**

1. **Plan:** the `planner` agent explores the live site and writes a test plan in `specs/`.
2. **Review the plan:** I decide scope and priorities: which scenarios are smoke, which become separate parameterised tests, which bugs become known-issue tests.
3. **Generate:** the `generator` agent writes tests and page objects, one section at a time, running each section before the next.
4. **Review the code** against the rules in `CLAUDE.md` (data-test locators, test data in `test-data/`, no `waitForTimeout`, a plan annotation on every test).
5. **Mutation check:** I break an expected value on purpose (e.g. `TAX_RATE` 0.08 → 0.09) and confirm that exactly the expected tests fail (4 of 22).

**Where the AI was wrong, and how I caught it**

- **A flaky test in CI.** The generated test for `performance_glitch_user` passed locally but was flaky in CI. The planner had even noted that this user is slow, yet the generator kept the default 5 s timeout. I raised the timeout for that user only and verified the fix with `--repeat-each=10`, instead of relying on retries.
- **`test.fail()` was hiding real failures.** Marking a whole test as "expected to fail" counts *any* failure as expected. I moved `test.fail()` inside the test, right before the buggy assertion, and proved it by breaking a precondition: the test now reports a real failure. This change immediately exposed hidden failures on WebKit.
- **A wrong root-cause guess.** The AI first blamed the WebKit failures on filling the form too early. Adding waits did not help. A trace with a millisecond timeline showed the real cause in the site's own code (the burger-menu blur race above).
- **An unverified assumption.** The plan assumed that each checkout field accepts whitespace on its own; only the "all fields at once" case had been checked. I verified each field manually before the tests were written.
- **Review fixes:** prices compared as `$10.5` instead of `$10.50`, an assertion that could never fail, duplicated checks and an outdated comment.

## Project structure

```
api-clients/     API clients (PetApi, StoreApi, UserApi)
pages/           Page objects (LoginPage, InventoryPage, CartPage, CheckoutPage)
specs/           Test plans (UI, E2E, API), one numbered scenario per test
test-data/       Users, products, checkout data, expected messages, known issues
tests/ui/        Login and session tests
tests/e2e/       Purchase flow tests
tests/api/       Petstore API tests and fixtures (factories, guaranteed cleanup)
CLAUDE.md        Project conventions and rules for the AI agent
.github/         CI: run all tests, publish the HTML report to GitHub Pages
```

## Run locally

```bash
npm ci
npx playwright install --with-deps

npx playwright test                         # everything
npx playwright test --project=chromium      # UI + E2E in one browser
npx playwright test --project=api           # API tests only
npx playwright test --grep @smoke           # smoke tests only
npx playwright show-report                  # open the HTML report
```

## Tech stack

Playwright Test · TypeScript · Page Object Model · API fixtures with factories · GitHub Actions · GitHub Pages · Claude Code · Playwright Test Agents (MCP)

---

Author: **Yahor Viniarski**, QA Engineer · [LinkedIn](https://www.linkedin.com/in/yahor-viniarski-5251a4361)