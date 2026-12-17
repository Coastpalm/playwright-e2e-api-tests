# Test plans

Each scenario has a number. Tests reference it with an annotation, e.g. `{ type: 'test-plan', description: 'e2e-3.2.1' }`, so every test can be traced back to its plan.

| Plan | Covers | Tests |
| --- | --- | --- |
| [saucedemo-ui.md](saucedemo-ui.md) | Sauce Demo login and session | `tests/ui/` |
| [saucedemo-e2e.md](saucedemo-e2e.md) | Sauce Demo purchase flow | `tests/e2e/` |
| [petstore-api.md](petstore-api.md) | Swagger Petstore: pet, store, user | `tests/api/` |

Plans were drafted by the Playwright `planner` agent from the live sites, then reviewed and edited by me.