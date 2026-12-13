# Swagger Petstore API Test Plan

## Application Overview

Scope: the `pet` and `store` endpoints of the Swagger Petstore API (spec: https://petstore.swagger.io/v2/swagger.json, Swagger 2.0, API version 1.0.7; UI: https://petstore.swagger.io). Tests run in the `api` Playwright project (no browser) with baseURL `https://petstore.swagger.io/v2/`, so request paths have no leading slash ('pet', not '/pet'). Expected results below were verified with real requests (Playwright `request` client) on 2026-12-13.

No formal requirements beyond the Swagger spec. Scenarios cover CRUD happy paths, not-found handling, input validation and content negotiation. Where the live server differs from the spec or REST conventions, the scenario states the actual behaviour and how to handle it (see "Differences from spec / REST conventions").

Every test gets a Playwright annotation linking it to its scenario: `{ annotation: { type: 'test-plan', description: '<scenario number>' } }`.

Shared public server rules (apply to every scenario):
- Each test creates its own data with a unique id and never relies on data created by anyone else (including other tests).
- Always send an explicit `id`. Never let the server assign one: an empty body produced id 9223372036854775720, which is beyond `Number.MAX_SAFE_INTEGER` and cannot be read back exactly in JavaScript.
- Unique ids: `Date.now() * 1000 + random(0..999)` (about 1.8e15, below 2^53, so safe as a JS number).
- Everything a test creates is deleted in fixture teardown, even when the test fails. Teardown ignores 404 (the test may already have deleted it).
- Never assert exact list sizes, inventory counts or before/after count differences; other users change them at any time. Check that our own item is present and that items have the right shape/values.
- Read-after-write was consistent in the probe (10 of 10 GETs right after POST/PUT returned the new state), so no polling is needed. If this ever becomes flaky, use `expect.poll`, never `waitForTimeout`.

Requests:
- JSON bodies are sent with Playwright's `data: <object>`, which sets `Content-Type: application/json` automatically. Add `Accept: application/json` via `extraHTTPHeaders` (the server can answer in XML: the 415 response below came back as `application/xml`).
- All successful and most error responses have `Content-Type: application/json`.

Response models (check these types; `int64` ids are JS numbers):
- Pet: `id` number (integer), `name` string, `photoUrls` string[], `category` { `id` number, `name` string }, `tags` array of { `id` number, `name` string }, `status` string, one of available | pending | sold. Spec-required fields: `name`, `photoUrls`.
- Order: `id` number, `petId` number, `quantity` integer, `shipDate` string (date-time), `status` string, one of placed | approved | delivered, `complete` boolean.
- ApiResponse (used for delete results and errors): `code` number, `type` string, `message` string.

Suggested test data:
- `test-data/pets.ts`:
  - `uniqueId()` as above.
  - `buildPet(overrides?)`: returns a full valid Pet with a unique id, e.g. `{ id, category: { id: 1, name: 'dogs' }, name: 'e2e-dog-<id>', photoUrls: ['https://example.com/dog.png'], tags: [{ id: 1, name: 'e2e' }], status: 'available' }`. The 'e2e-' prefix makes our data easy to recognise on the shared server.
  - `petStatus = { available: 'available', pending: 'pending', sold: 'sold' } as const`.
  - `invalidPetBodies`: `malformedJson: '{"id": 1, "name": '` (raw string), `wrongIdType: { id: 'abc', name: 'e2e-dog', photoUrls: [] }`, `missingRequired` (built per test with a unique id and only `status`).
- `test-data/orders.ts`:
  - `buildOrder(overrides?)`: returns a full valid Order with a unique id, e.g. `{ id, petId: uniqueId(), quantity: 2, shipDate: '2026-12-13T10:00:00.000Z', status: 'placed', complete: false }`.
- `test-data/api-messages.ts`, exact bodies as observed:
  - `petNotFound = { code: 1, type: 'error', message: 'Pet not found' }`
  - `orderNotFound = { code: 1, type: 'error', message: 'Order not found' }` (GET)
  - `orderNotFoundOnDelete = { code: 404, type: 'unknown', message: 'Order Not Found' }` (DELETE)
  - `deleted(id) = { code: 200, type: 'unknown', message: String(id) }` (successful DELETE of a pet or an order)

Suggested fixture (`tests/api/fixtures.ts`), extending Playwright's `test`:
- `petApi` / `storeApi` helpers wrapping the `request` fixture: `createPet(pet)`, `getPet(id)`, `updatePet(pet)`, `findPetsByStatus(status)`, `deletePet(id)`, `placeOrder(order)`, `getOrder(id)`, `deleteOrder(id)`, `getInventory()`. Each returns the `APIResponse`, so tests keep their own status and body assertions. API tests have no pages, so these helpers do the job page objects do in the UI tests.
- `createdPet` / `createdOrder` fixtures: create one item through the API before the test (assert 200 in the fixture), hand it to the test, and delete it in teardown. Arrange steps below that say "create a pet via the fixture" use these.
- A tracker in the fixture records every id a test creates directly (e.g. the create scenarios), and teardown deletes them, ignoring 404.
- Tests import `test` and `expect` from `./fixtures`, not from `@playwright/test`.

Differences from spec / REST conventions (observed 2026-12-13):
- Create returns 200, not 201. Delete returns 200 with an ApiResponse body, not 204.
- Invalid bodies (malformed JSON, wrong field type) return 500 `{ code: 500, type: 'unknown', message: 'something bad happened' }`. The spec documents 405 "Invalid input"; REST convention would be 400.
- No body validation: a pet without the required `name` and `photoUrls` is created (200, server fills `photoUrls: []`, `tags: []`); `status` outside the enum (e.g. 'not-a-status') is accepted; `{}` creates a pet with a server-generated int64 id.
- A request body without `Content-Type` (or with `text/plain`) returns 415 Unsupported Media Type. This matches REST conventions but is not in the spec. The 415 body is XML (`<apiResponse><type>unknown</type></apiResponse>`) even when JSON is accepted, so check only the status.
- Error `code` field is inconsistent: GET not-found returns `code: 1, type: 'error'`; DELETE order not-found returns `code: 404, type: 'unknown'`; DELETE pet that does not exist returns 404 with an empty body (no JSON).
- `GET pet/abc` and `GET store/order/abc` (non-numeric ids) return 404 with a Java `NumberFormatException` message, not the documented 400.
- `GET store/order/{orderId}` documents 1 ≤ id ≤ 10, but any int64 id works (required here for unique ids on a shared server). `GET store/order/0` returns 404, not the documented 400.
- `findByStatus` with an invalid status, or with no status, returns 200 `[]`, not the documented 400.
- `shipDate` is echoed in a different format: sent `2026-12-13T10:00:00.000Z`, returned `2026-12-13T10:00:00.000+0000`. Compare as instants (`new Date(...).getTime()`), not as strings.
- `store/inventory` returns counts for any status string ever used (e.g. 'string', 'not-a-status'), not just available/pending/sold.

Known-issue handling: scenarios whose correct expectation (from the spec or REST conventions) disagrees with the live server are marked **Known issue**. Keep the correct assertion, mark the test with `test.fail()` and add an annotation `{ type: 'issue', description: '<actual behaviour>' }`. The suite stays green, the bug stays visible in the report, and Playwright flags the test as soon as the server is fixed. Do not change the assertion to match the buggy behaviour.

## Test Scenarios

### 1. Pet

**Seed:** none (API tests use the `request` fixture; no browser page)

#### 1.1. should create a pet when a valid body is posted @smoke @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. POST `pet`, headers `Content-Type: application/json`, `Accept: application/json`, body `buildPet()` (status 'available'); register the id for teardown
    - expect: status 200
    - expect: response `Content-Type` contains application/json
    - expect: body equals the sent pet (id, name, category, photoUrls, tags, status)
    - expect: types: id number, name string, photoUrls string[], category.id number, category.name string, tags[] items { id number, name string }, status string

#### 1.2. should return the pet when it is requested by id @smoke @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. Arrange: create a pet via the fixture
  2. GET `pet/{id}`, header `Accept: application/json`
    - expect: status 200
    - expect: body equals the created pet
    - expect: required fields `name` (string) and `photoUrls` (string[]) are present; other types as in 1.1

#### 1.3. should update the pet when a changed body is sent with PUT @smoke @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. Arrange: create a pet via the fixture (status 'available')
  2. PUT `pet`, headers `Content-Type: application/json`, `Accept: application/json`, body = created pet with `name: '<name>-updated'` and `status: 'sold'`
    - expect: status 200
    - expect: body equals the updated pet (same id; new name and status)
  3. GET `pet/{id}`
    - expect: status 200; name and status are the updated values

#### 1.4. should include the created pet when pets are found by its status @regression @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. Arrange: create a pet via the fixture with status 'pending'
  2. GET `pet/findByStatus?status=pending` (pass `params: { status: 'pending' }`), header `Accept: application/json`
    - expect: status 200
    - expect: body is an array that contains an item with our id, and that item equals the created pet
    - expect: every item has `status` 'pending'
    - expect: no assertion on array length; no type checks on other users' items (only on ours)

#### 1.5. should delete the pet when it is deleted by id @smoke @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. Arrange: create a pet via the fixture
  2. DELETE `pet/{id}`, header `Accept: application/json`
    - expect: status 200
    - expect: body equals `deleted(id)`: { code: 200, type: 'unknown', message: '<id as string>' }; code number, type string, message string
  3. GET `pet/{id}`
    - expect: status 404

#### 1.6. should return not found when a non-existent pet id is requested @regression @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. GET `pet/{uniqueId()}` (an id that was never created), header `Accept: application/json`
    - expect: status 404
    - expect: body equals `petNotFound`: { code: 1, type: 'error', message: 'Pet not found' }

#### 1.7. should return not found when a deleted pet is requested @regression @api

**File:** `tests/api/pet.spec.ts`

**Steps:**
  1. Arrange: create a pet via the fixture, then DELETE `pet/{id}` (expect 200)
  2. GET `pet/{id}`
    - expect: status 404
    - expect: body equals `petNotFound`

#### 1.8. should reject pet creation when the body is invalid @regression @api

**File:** `tests/api/pet.spec.ts`

**Test cases (one input = one test):**

##### 1.8.1. should reject pet creation when the body is malformed JSON @regression @api

**Steps:**
  1. POST `pet`, headers `Content-Type: application/json`, `Accept: application/json`, raw body `invalidPetBodies.malformedJson`
    - expect: status is a 4xx client error (spec: 405 "Invalid input"; REST: 400)
    - **Known issue:** server returns 500 { code: 500, type: 'unknown', message: 'something bad happened' }. Mark with `test.fail()` and annotation `{ type: 'issue', description: 'Server bug: malformed JSON body returns 500 "something bad happened" instead of a 4xx client error (spec: 405 Invalid input)' }`.

##### 1.8.2. should reject pet creation when id has the wrong type @regression @api

**Steps:**
  1. POST `pet`, headers as above, body `invalidPetBodies.wrongIdType` (`id: 'abc'`)
    - expect: status is a 4xx client error (spec: 405; REST: 400)
    - **Known issue:** server returns 500 'something bad happened'. Mark with `test.fail()` and annotation `{ type: 'issue', description: 'Server bug: non-numeric pet id ("abc") returns 500 "something bad happened" instead of a 4xx client error (spec: 405 Invalid input)' }`.

##### 1.8.3. should reject pet creation when required name and photoUrls are missing @regression @api

**Steps:**
  1. POST `pet`, headers as above, body `{ id: uniqueId(), status: 'available' }`; register the id for teardown, because the server creates it
    - expect: status is a 4xx client error (spec: 405; REST: 400)
    - expect: GET `pet/{id}` returns 404 (nothing was created)
    - **Known issue:** server returns 200 and creates the pet (`photoUrls: []`, `tags: []`, no name). Mark with `test.fail()` and annotation `{ type: 'issue', description: 'Server bug: pet without required name and photoUrls is accepted with 200 and created, instead of a 4xx client error (spec: 405 Invalid input)' }`; teardown still deletes the pet.

#### 1.9. should reject pet requests when the Content-Type header is missing @regression @api

**File:** `tests/api/pet.spec.ts`

**Test cases (one input = one test):**

##### 1.9.1. should return unsupported media type when a pet is created without Content-Type @regression @api

**Steps:**
  1. POST `pet` with body `JSON.stringify(buildPet())` as a string and no `Content-Type` header (Playwright sends none for string data); header `Accept: application/json`; register the id for teardown
    - expect: status 415
    - expect: GET `pet/{id}` returns 404 (pet not created)
    - expect: no assertion on the 415 body (it is XML; see differences)

##### 1.9.2. should return unsupported media type when a pet is updated without Content-Type @regression @api

**Steps:**
  1. Arrange: create a pet via the fixture
  2. PUT `pet` with body `JSON.stringify({ ...pet, name: '<name>-updated' })` as a string and no `Content-Type` header
    - expect: status 415
    - expect: GET `pet/{id}` still returns the original name (not updated)

### 2. Store

**Seed:** none (API tests use the `request` fixture; no browser page)

#### 2.1. should place an order when a valid body is posted @smoke @api

**File:** `tests/api/store.spec.ts`

**Steps:**
  1. POST `store/order`, headers `Content-Type: application/json`, `Accept: application/json`, body `buildOrder()`; register the id for teardown
    - expect: status 200
    - expect: response `Content-Type` contains application/json
    - expect: id, petId, quantity, status ('placed') and complete (false) equal the sent values
    - expect: shipDate is a string that is the same instant as the sent value (`new Date(...).getTime()` equal; format differs: '+0000' not 'Z')
    - expect: types: id number, petId number, quantity integer, shipDate string, status string, complete boolean

#### 2.2. should return the order when it is requested by id @smoke @api

**File:** `tests/api/store.spec.ts`

**Steps:**
  1. Arrange: create an order via the fixture
  2. GET `store/order/{id}`, header `Accept: application/json`
    - expect: status 200
    - expect: body matches the created order (shipDate compared as an instant), types as in 2.1
    - note: the spec limits orderId to 1..10, but a unique large id works and is required on a shared server

#### 2.3. should delete the order when it is deleted by id @smoke @api

**File:** `tests/api/store.spec.ts`

**Steps:**
  1. Arrange: create an order via the fixture
  2. DELETE `store/order/{id}`, header `Accept: application/json`
    - expect: status 200
    - expect: body equals `deleted(id)`: { code: 200, type: 'unknown', message: '<id as string>' }
  3. GET `store/order/{id}`
    - expect: status 404

#### 2.4. should return stock counts by status when the inventory is requested @smoke @api

**File:** `tests/api/store.spec.ts`

**Steps:**
  1. Arrange: create a pet via the fixture with status 'available' (so at least one available pet exists, whatever other users do)
  2. GET `store/inventory`, header `Accept: application/json`
    - expect: status 200
    - expect: body is a JSON object (not an array) whose every value is an integer ≥ 0
    - expect: key 'available' exists and is ≥ 1
    - expect: no assertions on exact counts, on the set of keys, or on count changes (other users create pets with arbitrary statuses at any time)

#### 2.5. should return not found when a non-existent order id is requested @regression @api

**File:** `tests/api/store.spec.ts`

**Steps:**
  1. GET `store/order/{uniqueId()}` (never created), header `Accept: application/json`
    - expect: status 404
    - expect: body equals `orderNotFound`: { code: 1, type: 'error', message: 'Order not found' }

#### 2.6. should return not found when a non-existent order is deleted @regression @api

**File:** `tests/api/store.spec.ts`

**Steps:**
  1. DELETE `store/order/{uniqueId()}` (never created), header `Accept: application/json`
    - expect: status 404
    - expect: body equals `orderNotFoundOnDelete`: { code: 404, type: 'unknown', message: 'Order Not Found' } (note: different `code`/`type`/`message` casing than GET not-found)
