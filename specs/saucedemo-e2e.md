# SauceDemo Purchase Flow E2E Test Plan

## Application Overview

Scope: end-to-end purchase flow of https://www.saucedemo.com as standard_user: inventory -> cart -> checkout step one (customer info) -> step two (overview) -> complete. Each test starts in a fresh browser context at the login page (seed tests/seed.spec.ts) and logs in via the UI in beforeEach; no test may depend on another test's cart. Verified on the live site on 2026-12-15.

Each test gets the annotation { annotation: { type: 'test-plan', description: 'e2e-<number>' } }, e.g. 'e2e-1.1', so numbers do not clash with specs/saucedemo-ui.md, whose annotations are plain numbers like '1.2'. All tests are tagged @e2e plus @smoke or @regression in the title (@smoke only on 1.1 and 3.2). Tests are grouped by section with test.describe: 'Purchase', 'Cart', 'Prices', 'Checkout validation', 'Cancel'.

Known-issue handling (same as specs/petstore-api.md): scenarios marked **Known issue** keep the correct assertion, are declared with test.fail() and get a second annotation { type: 'issue', description: '<server/site bug>' } with the description from test-data/checkout.ts knownIssues. The suite stays green, the bug stays visible in the report, and Playwright flags the test as soon as the site is fixed. Never change the assertion to match the buggy behaviour. playwright.config sets testIdAttribute = 'data-test', so every locator below is getByTestId('<value>') unless a getByRole is stated.

Pages and verified locators (data-test values):
- Inventory (/inventory.html): title 'Products'; list getByTestId('inventory-list'); items getByTestId('inventory-item'); item name getByTestId('inventory-item-name'); price getByTestId('inventory-item-price') (text like '$29.99'); add button getByTestId('add-to-cart-<slug>') (text 'Add to cart'); after click the same button becomes getByTestId('remove-<slug>') (text 'Remove'); cart link getByTestId('shopping-cart-link'); cart badge getByTestId('shopping-cart-badge') (span with the count; element is ABSENT, not '0', when the cart is empty).
- Cart (/cart.html): title 'Your Cart'; list getByTestId('cart-list'); rows getByTestId('inventory-item'); quantity getByTestId('item-quantity') (always '1'); name getByTestId('inventory-item-name'); price getByTestId('inventory-item-price'); remove getByTestId('remove-<slug>'); getByTestId('continue-shopping') (button 'Continue Shopping'); getByTestId('checkout') (button 'Checkout'). Labels: getByTestId('cart-quantity-label') 'QTY', getByTestId('cart-desc-label') 'Description'.
- Checkout step one (/checkout-step-one.html): title 'Checkout: Your Information'; getByTestId('firstName') (placeholder 'First Name'), getByTestId('lastName') (placeholder 'Last Name'), getByTestId('postalCode') (placeholder 'Zip/Postal Code'); getByTestId('continue') (input type=submit, value 'Continue'); getByTestId('cancel') (button 'Cancel'); error banner getByTestId('error') (h3) and dismiss getByTestId('error-button').
- Checkout step two / overview (/checkout-step-two.html): title 'Checkout: Overview'; item rows, names, prices and quantity as in the cart; getByTestId('payment-info-label') 'Payment Information:', getByTestId('payment-info-value') 'SauceCard #31337'; getByTestId('shipping-info-label') 'Shipping Information:', getByTestId('shipping-info-value') 'Free Pony Express Delivery!'; getByTestId('total-info-label') 'Price Total'; getByTestId('subtotal-label') text 'Item total: $X'; getByTestId('tax-label') text 'Tax: $X.XX'; getByTestId('total-label') text 'Total: $X.XX'; getByTestId('cancel') 'Cancel'; getByTestId('finish') 'Finish'.
- Complete (/checkout-complete.html): title 'Checkout: Complete!'; getByTestId('complete-header') = 'Thank you for your order!' (h2, also getByRole('heading', { name: 'Thank you for your order!' })); getByTestId('complete-text') = 'Your order has been dispatched, and will arrive just as fast as the pony can get there!'; getByTestId('pony-express') (img, alt 'Pony Express'); getByTestId('back-to-products') (button 'Back Home'); getByTestId('generate-pdf-order') (button 'Generate PDF order', out of scope).
- Item slug rule: data-test slug = lower-case product name with spaces replaced by '-'; other characters are kept verbatim. Note the 6th product slug is NOT a clean slug: 'test.allthethings()-t-shirt-(red)'. Product title links in cart use id-based values (e.g. 'item-4-title-link'), not slugs - do not use them.

Product catalogue (verified, default sort A-Z, 6 items):
- sauce-labs-backpack 'Sauce Labs Backpack' $29.99
- sauce-labs-bike-light 'Sauce Labs Bike Light' $9.99
- sauce-labs-bolt-t-shirt 'Sauce Labs Bolt T-Shirt' $15.99
- sauce-labs-fleece-jacket 'Sauce Labs Fleece Jacket' $49.99
- sauce-labs-onesie 'Sauce Labs Onesie' $7.99
- test.allthethings()-t-shirt-(red) 'Test.allTheThings() T-Shirt (Red)' $15.99

Suggested page objects (do not write here; style as pages/LoginPage.ts: readonly page + readonly Locator fields assigned in the constructor, async methods):
- LoginPage (pages/LoginPage.ts): reuse UNCHANGED (goto(), login(username, password)).
- InventoryPage (pages/InventoryPage.ts): keep title, inventoryList, menuButton, logoutLink, goto(), logout(). Add readonly cartLink (getByTestId('shopping-cart-link')), cartBadge (getByTestId('shopping-cart-badge')), items (getByTestId('inventory-item')). Add methods: addToCart(slug) clicks getByTestId(`add-to-cart-${slug}`); removeFromCart(slug) clicks getByTestId(`remove-${slug}`); addButton(slug)/removeButton(slug) returning Locators for assertions; getPrice(slug) returns the price Locator/number by filtering items (getByTestId('inventory-item').filter({ has: addButton(slug) or removeButton(slug) }) then getByTestId('inventory-item-price')); openCart().
- CartPage (new pages/CartPage.ts): readonly title, cartList, items, itemNames, itemPrices, continueShoppingButton, checkoutButton, cartBadge; methods: goto() (/cart.html), removeItem(slug), continueShopping(), checkout(), getItemNames(), getItemPrices() (parse '$' to number).
- CheckoutPage (new pages/CheckoutPage.ts, as requested; it covers three URLs - step one, overview, complete - so fields are grouped by prefix; splitting into CheckoutInfoPage/CheckoutOverviewPage/CheckoutCompletePage is a reasonable alternative if the class grows, but the plan assumes one class): common title; step one: firstNameInput, lastNameInput, postalCodeInput, continueButton, cancelButton, errorMessage, errorDismissButton; methods fillInformation(first, last, postal), continue(). Overview: itemNames, itemPrices, itemTotalLabel, taxLabel, totalLabel, finishButton (cancelButton shared), paymentInfoValue, shippingInfoValue; methods getAmount(label: Locator) which strips everything up to '$' and returns Number, finish(). Complete: completeHeader, completeText, backHomeButton, ponyImage; methods backHome().

Suggested test data (never hard-code in tests):
- Reuse test-data/users.ts (users.standard, PASSWORD) and, only if needed, test-data/messages.ts (no checkout messages belong there).
- test-data/products.ts: export const products = { backpack: { slug: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', price: 29.99 }, bikeLight: {... 9.99}, boltTShirt: {... 15.99}, fleeceJacket: {... 49.99}, onesie: {... 7.99}, redTShirt: { slug: 'test.allthethings()-t-shirt-(red)', name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 } } as const; export const TAX_RATE = 0.08; export const priceCarts = { twoTShirts: [boltTShirt, redTShirt], onesieOnly: [onesie], allSixItems: [all six products] } (carts for 3.2), and floatArtifactCart = [backpack, bikeLight, onesie, fleeceJacket] (3.1, 3.3).
- test-data/checkout.ts: export const customer = { firstName: 'John', lastName: 'Doe', postalCode: '12345' } as const; export const checkoutErrors = { firstNameRequired: 'Error: First Name is required', lastNameRequired: 'Error: Last Name is required', postalCodeRequired: 'Error: Postal Code is required' } as const; export const confirmation = { title: 'Checkout: Complete!', header: 'Thank you for your order!', text: 'Your order has been dispatched, and will arrive just as fast as the pony can get there!' } as const; plus titles: cart 'Your Cart', step one 'Checkout: Your Information', overview 'Checkout: Overview'; whitespaceOnly = '   '; export const knownIssues = { itemTotalDecimals: 'Site bug: Item total is not formatted to 2 decimals; cart backpack + bike light + onesie + fleece jacket shows "Item total: $97.96000000000001"', whitespaceAccepted: 'Site bug: whitespace-only value in a required checkout field is accepted and checkout continues to the overview', enterCancels: 'Site bug: pressing Enter in a checkout field activates Cancel (first submit button in the form) and returns to the cart, losing the entered data' } as const.
- Expected prices come from products.ts (or are read from the page); expected totals are COMPUTED in the test, never typed as literals.

Price rules observed (computed for 6 different carts):
- Item total = exact sum of item prices, label format 'Item total: $<number>' with NO fixed 2-decimal formatting. Cart 29.99+9.99+7.99+49.99 renders 'Item total: $97.96000000000001' (floating-point artifact shown to the user, a site bug; covered as known issue 3.3). Other carts render cleanly (25.98, 7.99, 31.98, 129.94).
- Tax = 8% of Item total, rounded to nearest cent, label 'Tax: $0.00' format always 2 decimals. Evidence: 29.99 -> 2.40 (2.3992); 25.98 -> 2.08 (2.0784); 7.99 -> 0.64 (0.6392); 31.98 -> 2.56 (2.5584); 97.96 -> 7.84 (7.8368); 129.94 -> 10.40 (10.3952).
- Total = Item total + Tax, 2 decimals: 29.99 -> 'Total: $32.39'; 25.98 -> $28.06; 7.99 -> $8.63; 31.98 -> $34.54; 97.96 -> $105.80; 129.94 -> $140.34.
- Parsing rule for tests: extract the number with a regex (/\$(\d+(\.\d+)?)/), compare Item total to the sum with expect(...).toBeCloseTo(sum, 2) (do NOT assert the raw label text, or the 97.96 cart fails on the float artifact); assert tax with toBeCloseTo(Math.round(itemTotal * TAX_RATE * 100) / 100, 2) and total with toBeCloseTo(itemTotal + tax, 2). Where the exact label text is asserted (single-item cart) compute the expected string with toFixed(2).

Observed behaviours / surprises:
- Step-one validation order is First Name, then Last Name, then Postal Code. All three empty shows only 'Error: First Name is required'. Error texts (exact): 'Error: First Name is required', 'Error: Last Name is required', 'Error: Postal Code is required'. User stays on /checkout-step-one.html; error can be dismissed with getByTestId('error-button'). Note these have the prefix 'Error:' (not 'Epic sadface:' as on login).
- Whitespace-only values ('  ') in all three fields are ACCEPTED and proceed to the overview (no trimming validation). Site bug; covered as known issue 4.3 (one test per field). Per-field behaviour verified manually on 2026-12-16: each field alone accepts whitespace-only input.
- Pressing Enter inside a step-one field activates Cancel, not Continue (Cancel is the first submit button in the form), so the user lands on /cart.html with the form data lost. Site bug; covered as known issue 4.4. All other tests must click getByTestId('continue') and never use Enter.
- Cancel on step one -> /cart.html (cart contents and badge unchanged). Cancel on step two -> /inventory.html (cart contents and badge unchanged; items still show 'Remove').
- Continue Shopping on the cart page -> /inventory.html; the cart keeps its items (badge unchanged).
- Cart badge shows the count ('1', '2', ...) and disappears when the count reaches 0 (the cart link's accessible name is 'Cart, empty' when empty).
- The cart is stored client-side and survives page reload on inventory (badge and Remove buttons restored) and even a logout/login in the same browser context; tests use fresh contexts, so this is not a problem, but never reuse a context between tests.
- After Finish the cart is empty: badge gone on the complete page and after Back Home, and /cart.html lists 0 items. Back Home -> /inventory.html.
- Quantity is always 1; there is no quantity control.
- Overview item rows show the same names/prices as the cart, in the order items were added (observed: Backpack, Bike Light, Onesie, Fleece Jacket).
- After ~11 minutes of idle time between two actions in one exploratory session, a subsequent submit on step one landed on the login page with the error "Epic sadface: You can only access '/inventory-item.html' when you are logged in." (session lost, unexplained; likely the site's session expiry or a flaky redirect). Not covered; tests are short and log in fresh.
- Console shows 1 error entry on every page (same as noted in specs/saucedemo-ui.md); not investigated, do not assert on console.
- Burger-menu blur race (low severity, observed 2026-12-16): the site's react-burger-menu calls document.activeElement.blur() in an effect that runs a few ms after each page renders (after the page title is already visible). Input typed into the first field right after page load can be lost: the field is focused, then blurred, and the text never arrives. Mostly visible on WebKit with automated typing (Playwright fill reports success but the field stays empty); a fast real user could hit it too. Tests handle it in CheckoutPage.fillInformation, which re-fills each field until it holds its value (expect(...).toPass, 5000 ms).
- No waitForTimeout: rely on web-first assertions (toHaveURL, toBeVisible, toHaveText, toHaveCount) for every navigation.

Out of scope: sorting, item detail pages, About/Reset App State menu links, problem/glitch/error/visual users, 'Generate PDF order', checkout with an empty cart (not verified).

## Test Scenarios

### 1. Purchase

**Seed:** `tests/seed.spec.ts`

#### 1.1. should complete the purchase and show the confirmation page when one item is bought @smoke @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach: open / (seed) and log in via LoginPage as users.standard / PASSWORD
    - expect: URL is /inventory.html and getByTestId('title') has text 'Products'
    - expect: Cart badge is absent (toHaveCount(0))
  2. Click getByTestId('add-to-cart-sauce-labs-backpack') (products.backpack)
    - expect: Button getByTestId('remove-sauce-labs-backpack') is visible with text 'Remove'
    - expect: getByTestId('shopping-cart-badge') has text '1'
  3. Click getByTestId('shopping-cart-link')
    - expect: URL is /cart.html and title is 'Your Cart'
    - expect: Exactly one getByTestId('inventory-item') row with name 'Sauce Labs Backpack', price '$29.99', quantity '1'
  4. Click getByTestId('checkout')
    - expect: URL is /checkout-step-one.html and title is 'Checkout: Your Information'
  5. Fill firstName, lastName, postalCode from customer (John / Doe / 12345) and click getByTestId('continue')
    - expect: URL is /checkout-step-two.html and title is 'Checkout: Overview'
    - expect: Overview lists one item 'Sauce Labs Backpack' with price '$29.99'
    - expect: payment-info-value is 'SauceCard #31337' and shipping-info-value is 'Free Pony Express Delivery!'
    - expect: subtotal-label 'Item total: $29.99', tax-label 'Tax: $2.40', total-label 'Total: $32.39' (expected strings computed from products.backpack.price and TAX_RATE, not typed)
  6. Click getByTestId('finish')
    - expect: URL is /checkout-complete.html and title is 'Checkout: Complete!'
    - expect: complete-header has text 'Thank you for your order!'
    - expect: complete-text has text 'Your order has been dispatched, and will arrive just as fast as the pony can get there!'
    - expect: pony-express image and back-to-products button ('Back Home') are visible
    - expect: Cart badge is absent

#### 1.2. should list all items on the overview and complete the purchase when several items are bought @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login as standard_user. On inventory add backpack, bike light and onesie (products.*) with their add-to-cart-<slug> buttons
    - expect: Cart badge has text '3'
    - expect: Each of the three buttons has switched to Remove
  2. Open the cart
    - expect: Cart shows exactly 3 rows with the names and prices of the added products (order of adding), none of the other products
  3. Click checkout, fill customer data, click continue
    - expect: Overview shows the same 3 names and prices (toHaveCount(3) plus text per row)
    - expect: Cart badge still '3'
  4. Click finish
    - expect: URL is /checkout-complete.html with header 'Thank you for your order!'

#### 1.3. should empty the cart and return to inventory when the order is finished and Back Home is clicked @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login as standard_user. Add one item (products.bikeLight), checkout with customer data, click finish
    - expect: URL is /checkout-complete.html; cart badge absent
  2. Click getByTestId('back-to-products')
    - expect: URL is /inventory.html and title 'Products'
    - expect: Cart badge absent
    - expect: The add button getByTestId('add-to-cart-sauce-labs-bike-light') is visible again (not Remove)
  3. Click getByTestId('shopping-cart-link')
    - expect: URL is /cart.html and getByTestId('inventory-item') has count 0

### 2. Cart

**Seed:** `tests/seed.spec.ts`

#### 2.1. should update the cart badge count when items are added and removed on the inventory page @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login as standard_user. Check the badge on a fresh cart
    - expect: getByTestId('shopping-cart-badge') has count 0
  2. Add backpack, then bike light
    - expect: Badge text is '1' after the first add and '2' after the second
  3. Add onesie, then remove bike light
    - expect: Badge is '3' then '2'
  4. Remove the remaining two items (backpack, onesie)
    - expect: Badge text '1' then the badge element disappears (count 0)

#### 2.2. should remove the item and update the badge when Remove is clicked on the cart page @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Add backpack and bike light, open the cart
    - expect: Two rows; badge '2'
  2. Click getByTestId('remove-sauce-labs-backpack') on the cart page
    - expect: Only 'Sauce Labs Bike Light' row remains (count 1); backpack row gone
    - expect: Badge text is '1'
    - expect: URL stays /cart.html
  3. Click getByTestId('remove-sauce-labs-bike-light')
    - expect: Cart has 0 rows; badge absent; Continue Shopping and Checkout buttons still visible

#### 2.3. should toggle the button and update the badge when an item is removed from the inventory page @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Click add-to-cart-sauce-labs-bolt-t-shirt
    - expect: Button turns into getByTestId('remove-sauce-labs-bolt-t-shirt') with text 'Remove'; the add button is gone
    - expect: Badge '1'
  2. Click getByTestId('remove-sauce-labs-bolt-t-shirt')
    - expect: Button is back to 'Add to cart' (add-to-cart-sauce-labs-bolt-t-shirt visible); badge absent
  3. Open the cart
    - expect: Cart has 0 rows

#### 2.4. should return to the inventory and keep the cart when Continue Shopping is clicked @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Add the backpack, open the cart, click getByTestId('continue-shopping')
    - expect: URL is /inventory.html and title 'Products'
    - expect: Badge text is '1'; getByTestId('remove-sauce-labs-backpack') is visible
  2. Add the onesie, open the cart again
    - expect: Cart lists 2 rows (backpack, onesie); badge '2'

### 3. Prices

**Seed:** `tests/seed.spec.ts`

#### 3.1. should show Item total equal to the sum of item prices when several items are in the overview @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Add backpack, bike light, onesie and fleece jacket (29.99 + 9.99 + 7.99 + 49.99; the sum is a known floating-point case), open cart, checkout, fill customer data, continue
    - expect: Overview shows 4 rows
  2. Read every getByTestId('inventory-item-price') on the overview and parse the number; read getByTestId('subtotal-label') and parse the number after '$'
    - expect: Each row price equals the price in test data for that name
    - expect: Parsed Item total is close to the sum of the row prices (toBeCloseTo(sum, 2)); label starts with 'Item total: $'
    - expect: Do not assert the raw text here: the site renders 'Item total: $97.96000000000001' for this cart (floating-point artifact; the formatting is checked separately in known issue 3.3)

#### 3.2. should show Tax as 8 percent of Item total and Total as Item total plus Tax when the overview is shown @smoke @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. Parameterised over test-data priceCarts, one cart = one test (generated with a loop; one input = one test). For each cart: beforeEach login, add every product of the cart with its add-to-cart-<slug> button, open cart, checkout, fill customer data, continue
    - expect: Overview shows as many rows as the cart has products
  2. Compute expected values from test data only: itemTotal = sum of the cart's product prices; tax = Math.round(itemTotal * TAX_RATE * 100) / 100 (8 percent rounded to the nearest cent); total = itemTotal + tax. Parse the numbers from getByTestId('subtotal-label'), getByTestId('tax-label'), getByTestId('total-label')
    - expect: Parsed Item total is close to the computed itemTotal (toBeCloseTo, 2); the Item total text format is not asserted here (see 3.3)
    - expect: tax-label text equals 'Tax: $' + tax.toFixed(2)
    - expect: total-label text equals 'Total: $' + total.toFixed(2), and parsed Total is close to parsed Item total + parsed Tax (toBeCloseTo, 2)
    - expect: No expected amount is typed as a literal in the test

**Test cases (one cart = one test):**

##### 3.2.1. should show Tax as 8 percent of Item total and Total as Item total plus Tax when the cart has two t-shirts @smoke @e2e

**Steps:**
  1. Cart priceCarts.twoTShirts: bolt t-shirt + red t-shirt (15.99 + 15.99 = 31.98; observed Tax $2.56, Total $34.54)
    - expect: tax and total labels equal the values computed as in step 2 above

##### 3.2.2. should show Tax as 8 percent of Item total and Total as Item total plus Tax when the cart has only the onesie @smoke @e2e

**Steps:**
  1. Cart priceCarts.onesieOnly: onesie (7.99; observed Tax $0.64 from 0.6392, Total $8.63)
    - expect: tax and total labels equal the values computed as in step 2 above

##### 3.2.3. should show Tax as 8 percent of Item total and Total as Item total plus Tax when the cart has all six items @smoke @e2e

**Steps:**
  1. Cart priceCarts.allSixItems: all six products (129.94; observed Tax $10.40 from 10.3952, Total $140.34)
    - expect: tax and total labels equal the values computed as in step 2 above

#### 3.3. should show Item total with 2 decimals when the item prices sum to a floating-point artifact @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Add floatArtifactCart (backpack, bike light, onesie, fleece jacket: 29.99 + 9.99 + 7.99 + 49.99), open cart, checkout, fill customer data, continue
    - expect: Overview shows 4 rows
  2. Read getByTestId('subtotal-label')
    - expect: text equals 'Item total: $' + sum.toFixed(2), i.e. 'Item total: $97.96' (computed from test data, not typed)
    - **Known issue:** the site shows 'Item total: $97.96000000000001'. Declare with test.fail() and annotation { type: 'issue', description: knownIssues.itemTotalDecimals }.

### 4. Checkout validation

**Seed:** `tests/seed.spec.ts`

#### 4.1. should show a required-field error and stay on step one when a required checkout field is empty @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. Common precondition for every case: beforeEach login, add backpack, open cart, click checkout (URL /checkout-step-one.html). Then fill the other two fields with valid data from customer and click getByTestId('continue')
    - expect: See each case below; in all cases URL stays /checkout-step-one.html and the overview is not shown

**Test cases (one input = one test):**

##### 4.1.1. should show First Name required error when first name is empty @regression @e2e

**Steps:**
  1. Leave firstName empty; fill lastName 'Doe' and postalCode '12345'; click continue
    - expect: getByTestId('error') has text 'Error: First Name is required' (checkoutErrors.firstNameRequired)
    - expect: URL stays /checkout-step-one.html
  2. Click getByTestId('error-button')
    - expect: Error banner is removed (count 0)

##### 4.1.2. should show Last Name required error when last name is empty @regression @e2e

**Steps:**
  1. Fill firstName 'John' and postalCode '12345', leave lastName empty; click continue
    - expect: getByTestId('error') has text 'Error: Last Name is required' (checkoutErrors.lastNameRequired)
    - expect: URL stays /checkout-step-one.html; firstName and postalCode keep their typed values

##### 4.1.3. should show Postal Code required error when postal code is empty @regression @e2e

**Steps:**
  1. Fill firstName 'John' and lastName 'Doe', leave postalCode empty; click continue
    - expect: getByTestId('error') has text 'Error: Postal Code is required' (checkoutErrors.postalCodeRequired)
    - expect: URL stays /checkout-step-one.html

#### 4.2. should show the First Name required error first when all checkout fields are empty @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login, add backpack, open cart, click checkout; click continue with all three fields empty
    - expect: getByTestId('error') has text 'Error: First Name is required' only (validation order first name, last name, postal code)
    - expect: URL stays /checkout-step-one.html

#### 4.3. should reject the checkout and stay on step one when a required field contains only whitespace @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. Common precondition for every case: beforeEach login, add backpack, open cart, click checkout. Fill the field under test with whitespaceOnly ('   ') and the other two fields with valid data from customer, click getByTestId('continue')
    - expect: See each case below; in all cases URL stays /checkout-step-one.html and the overview is not shown
    - **Known issue (every case):** the site accepts whitespace-only values and continues to /checkout-step-two.html. Declare each case with test.fail() and annotation { type: 'issue', description: knownIssues.whitespaceAccepted }.

**Test cases (one input = one test):**

##### 4.3.1. should show First Name required error when first name contains only whitespace @regression @e2e

**Steps:**
  1. firstName = whitespaceOnly; lastName 'Doe', postalCode '12345'; click continue
    - expect: getByTestId('error') has text checkoutErrors.firstNameRequired
    - expect: URL stays /checkout-step-one.html

##### 4.3.2. should show Last Name required error when last name contains only whitespace @regression @e2e

**Steps:**
  1. lastName = whitespaceOnly; firstName 'John', postalCode '12345'; click continue
    - expect: getByTestId('error') has text checkoutErrors.lastNameRequired
    - expect: URL stays /checkout-step-one.html

##### 4.3.3. should show Postal Code required error when postal code contains only whitespace @regression @e2e

**Steps:**
  1. postalCode = whitespaceOnly; firstName 'John', lastName 'Doe'; click continue
    - expect: getByTestId('error') has text checkoutErrors.postalCodeRequired
    - expect: URL stays /checkout-step-one.html

#### 4.4. should continue to the overview and not cancel the checkout when Enter is pressed in a checkout field @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login, add backpack, open cart, click checkout. Fill all three fields with valid customer data, then press Enter in the postalCode field (the only test that uses Enter)
    - expect: URL is /checkout-step-two.html and title is 'Checkout: Overview' (Enter submits the form like Continue)
    - expect: URL is not /cart.html
    - **Known issue:** Enter activates Cancel (the first submit button in the form) and the user lands on /cart.html with the entered data lost. Declare with test.fail() and annotation { type: 'issue', description: knownIssues.enterCancels }.

### 5. Cancel

**Seed:** `tests/seed.spec.ts`

#### 5.1. should return to the cart and keep its items when Cancel is clicked on checkout step one @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Add backpack and onesie, open the cart, click checkout
    - expect: URL is /checkout-step-one.html
  2. Type customer.firstName into getByTestId('firstName'), click getByTestId('cancel')
    - expect: URL is /cart.html and title 'Your Cart'
    - expect: Cart is unchanged: exactly 2 rows with the same names and prices as before checkout (backpack, onesie); badge '2'

#### 5.2. should return to the inventory and keep the cart items when Cancel is clicked on checkout step two @regression @e2e

**File:** `tests/e2e/purchase.spec.ts`

**Steps:**
  1. beforeEach login. Add backpack, open cart, checkout, fill customer data, continue (overview), click getByTestId('cancel')
    - expect: URL is /inventory.html and title 'Products'
    - expect: Badge text '1' and getByTestId('remove-sauce-labs-backpack') is visible (no order was placed; no confirmation page)
