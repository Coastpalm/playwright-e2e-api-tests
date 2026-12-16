import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { CartPage } from '../../pages/CartPage';
import { CheckoutPage } from '../../pages/CheckoutPage';
import { users, PASSWORD } from '../../test-data/users';
import { products, TAX_RATE, formatPrice, priceCarts, floatArtifactCart, type Product } from '../../test-data/products';
import { customer, checkoutErrors, pageTitles, overviewInfo, confirmation, buttonTexts, whitespaceOnly, knownIssues } from '../../test-data/checkout';

let loginPage: LoginPage;
let inventoryPage: InventoryPage;
let cartPage: CartPage;
let checkoutPage: CheckoutPage;

test.beforeEach(async ({ page }) => {
  loginPage = new LoginPage(page);
  inventoryPage = new InventoryPage(page);
  cartPage = new CartPage(page);
  checkoutPage = new CheckoutPage(page);

  await loginPage.goto();
  await loginPage.login(users.standard, PASSWORD);
  await expect(page).toHaveURL(/inventory\.html/);
  await expect(inventoryPage.title).toHaveText(pageTitles.inventory);
});

async function addToCart(items: readonly Product[]) {
  for (const item of items) {
    await inventoryPage.addToCart(item.slug);
  }
}

async function goToOverview(items: readonly Product[]) {
  await goToStepOne(items);
  await checkoutPage.fillInformation(customer.firstName, customer.lastName, customer.postalCode);
  await checkoutPage.continueCheckout();
  await expect(checkoutPage.title).toHaveText(pageTitles.overview);
}

function sumPrices(items: readonly Product[]): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}

async function goToStepOne(items: readonly Product[] = [products.backpack]) {
  await addToCart(items);
  await inventoryPage.openCart();
  await cartPage.checkout();
  await expect(checkoutPage.title).toHaveText(pageTitles.stepOne);
}

test.describe('Purchase', () => {
  test('should complete the purchase and show the confirmation page when one item is bought @smoke @e2e', { annotation: { type: 'test-plan', description: 'e2e-1.1' } }, async ({ page }) => {
    const item = products.backpack;
    const itemTotal = item.price;
    const tax = Math.round(itemTotal * TAX_RATE * 100) / 100;
    const total = itemTotal + tax;

    // 1. (beforeEach: login) the cart badge is absent
    await expect(inventoryPage.cartBadge).toHaveCount(0);

    // 2. Add the backpack to the cart
    await inventoryPage.addToCart(item.slug);
    await expect(inventoryPage.removeButton(item.slug)).toBeVisible();
    await expect(inventoryPage.removeButton(item.slug)).toHaveText(buttonTexts.remove);
    await expect(inventoryPage.addButton(item.slug)).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveText('1');

    // 3. Open the cart
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.title).toHaveText(pageTitles.cart);
    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.itemNames).toHaveText([item.name]);
    await expect(cartPage.itemPrices).toHaveText([formatPrice(item.price)]);
    await expect(cartPage.itemQuantities).toHaveText(['1']);

    // 4. Click Checkout
    await cartPage.checkout();
    await expect(page).toHaveURL(/checkout-step-one\.html/);
    await expect(checkoutPage.title).toHaveText(pageTitles.stepOne);

    // 5. Fill the customer information and click Continue
    await checkoutPage.fillInformation(customer.firstName, customer.lastName, customer.postalCode);
    await checkoutPage.continueCheckout();
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.title).toHaveText(pageTitles.overview);
    await expect(checkoutPage.items).toHaveCount(1);
    await expect(checkoutPage.itemNames).toHaveText([item.name]);
    await expect(checkoutPage.itemPrices).toHaveText([formatPrice(item.price)]);
    await expect(checkoutPage.paymentInfoValue).toHaveText(overviewInfo.payment);
    await expect(checkoutPage.shippingInfoValue).toHaveText(overviewInfo.shipping);
    await expect(checkoutPage.itemTotalLabel).toHaveText(`Item total: ${formatPrice(itemTotal)}`);
    await expect(checkoutPage.taxLabel).toHaveText(`Tax: ${formatPrice(tax)}`);
    await expect(checkoutPage.totalLabel).toHaveText(`Total: ${formatPrice(total)}`);

    // 6. Click Finish
    await checkoutPage.finish();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await expect(checkoutPage.title).toHaveText(pageTitles.complete);
    await expect(checkoutPage.completeHeader).toHaveText(confirmation.header);
    await expect(checkoutPage.completeText).toHaveText(confirmation.text);
    await expect(checkoutPage.ponyImage).toBeVisible();
    await expect(checkoutPage.backHomeButton).toBeVisible();
    await expect(checkoutPage.backHomeButton).toHaveText(buttonTexts.backHome);
    await expect(checkoutPage.cartBadge).toHaveCount(0);
  });

  test('should list all items on the overview and complete the purchase when several items are bought @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-1.2' } }, async ({ page }) => {
    const items = [products.backpack, products.bikeLight, products.onesie];
    const names = items.map((p) => p.name);
    const prices = items.map((p) => formatPrice(p.price));
    const others = [products.boltTShirt, products.fleeceJacket, products.redTShirt];

    // 1. (beforeEach: login) add backpack, bike light and onesie
    await addToCart(items);
    await expect(inventoryPage.cartBadge).toHaveText(String(items.length));
    for (const item of items) {
      await expect(inventoryPage.removeButton(item.slug)).toBeVisible();
      await expect(inventoryPage.addButton(item.slug)).toHaveCount(0);
    }

    // 2. Open the cart
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.items).toHaveCount(items.length);
    await expect(cartPage.itemNames).toHaveText(names);
    await expect(cartPage.itemPrices).toHaveText(prices);
    for (const other of others) {
      await expect(cartPage.removeButton(other.slug)).toHaveCount(0);
    }

    // 3. Click Checkout, fill the customer data and click Continue
    await cartPage.checkout();
    await checkoutPage.fillInformation(customer.firstName, customer.lastName, customer.postalCode);
    await checkoutPage.continueCheckout();
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.items).toHaveCount(items.length);
    await expect(checkoutPage.itemNames).toHaveText(names);
    await expect(checkoutPage.itemPrices).toHaveText(prices);
    await expect(checkoutPage.cartBadge).toHaveText(String(items.length));

    // 4. Click Finish
    await checkoutPage.finish();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await expect(checkoutPage.completeHeader).toHaveText(confirmation.header);
  });

  test('should empty the cart and return to inventory when the order is finished and Back Home is clicked @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-1.3' } }, async ({ page }) => {
    const item = products.bikeLight;

    // 1. (beforeEach: login) add the bike light, check out with customer data and click Finish
    await goToOverview([item]);
    await checkoutPage.finish();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await expect(checkoutPage.cartBadge).toHaveCount(0);

    // 2. Click Back Home
    await checkoutPage.backHome();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.title).toHaveText(pageTitles.inventory);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    await expect(inventoryPage.addButton(item.slug)).toBeVisible();
    await expect(inventoryPage.removeButton(item.slug)).toHaveCount(0);

    // 3. Open the cart
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.items).toHaveCount(0);
  });
});

test.describe('Cart', () => {
  test('should update the cart badge count when items are added and removed on the inventory page @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-2.1' } }, async () => {
    const { backpack, bikeLight, onesie } = products;

    // 1. (beforeEach: login) check the badge on a fresh cart
    await expect(inventoryPage.cartBadge).toHaveCount(0);

    // 2. Add backpack, then bike light
    await inventoryPage.addToCart(backpack.slug);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await inventoryPage.addToCart(bikeLight.slug);
    await expect(inventoryPage.cartBadge).toHaveText('2');

    // 3. Add onesie, then remove bike light
    await inventoryPage.addToCart(onesie.slug);
    await expect(inventoryPage.cartBadge).toHaveText('3');
    await inventoryPage.removeFromCart(bikeLight.slug);
    await expect(inventoryPage.cartBadge).toHaveText('2');

    // 4. Remove the remaining two items (backpack, onesie)
    await inventoryPage.removeFromCart(backpack.slug);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await inventoryPage.removeFromCart(onesie.slug);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  test('should remove the item and update the badge when Remove is clicked on the cart page @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-2.2' } }, async ({ page }) => {
    const { backpack, bikeLight } = products;

    // 1. (beforeEach: login) add backpack and bike light, open the cart
    await addToCart([backpack, bikeLight]);
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.items).toHaveCount(2);
    await expect(cartPage.cartBadge).toHaveText('2');

    // 2. Click Remove on the backpack in the cart
    await cartPage.removeItem(backpack.slug);
    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.itemNames).toHaveText([bikeLight.name]);
    await expect(cartPage.removeButton(backpack.slug)).toHaveCount(0);
    await expect(cartPage.cartBadge).toHaveText('1');
    await expect(page).toHaveURL(/cart\.html/);

    // 3. Click Remove on the bike light
    await cartPage.removeItem(bikeLight.slug);
    await expect(cartPage.items).toHaveCount(0);
    await expect(cartPage.cartBadge).toHaveCount(0);
    await expect(cartPage.continueShoppingButton).toBeVisible();
    await expect(cartPage.checkoutButton).toBeVisible();
  });

  test('should toggle the button and update the badge when an item is removed from the inventory page @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-2.3' } }, async ({ page }) => {
    const item = products.boltTShirt;

    // 1. (beforeEach: login) add the bolt t-shirt
    await inventoryPage.addToCart(item.slug);
    await expect(inventoryPage.removeButton(item.slug)).toHaveText(buttonTexts.remove);
    await expect(inventoryPage.addButton(item.slug)).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveText('1');

    // 2. Click Remove on the bolt t-shirt
    await inventoryPage.removeFromCart(item.slug);
    await expect(inventoryPage.addButton(item.slug)).toBeVisible();
    await expect(inventoryPage.addButton(item.slug)).toHaveText(buttonTexts.addToCart);
    await expect(inventoryPage.removeButton(item.slug)).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveCount(0);

    // 3. Open the cart
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.items).toHaveCount(0);
  });

  test('should return to the inventory and keep the cart when Continue Shopping is clicked @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-2.4' } }, async ({ page }) => {
    const { backpack, onesie } = products;

    // 1. (beforeEach: login) add the backpack, open the cart, click Continue Shopping
    await inventoryPage.addToCart(backpack.slug);
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await cartPage.continueShopping();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.title).toHaveText(pageTitles.inventory);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await expect(inventoryPage.removeButton(backpack.slug)).toBeVisible();

    // 2. Add the onesie, open the cart again
    await inventoryPage.addToCart(onesie.slug);
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.items).toHaveCount(2);
    await expect(cartPage.itemNames).toHaveText([backpack.name, onesie.name]);
    await expect(cartPage.cartBadge).toHaveText('2');
  });
});

test.describe('Prices', () => {
  test('should show Item total equal to the sum of item prices when several items are in the overview @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-3.1' } }, async () => {
    const items = floatArtifactCart;
    const sum = sumPrices(items);

    // 1. (beforeEach: login) add the float artifact cart, open cart, checkout, fill customer data, continue
    await goToOverview(items);
    await expect(checkoutPage.items).toHaveCount(items.length);

    // 2. Read the row prices and the Item total from the overview
    await expect(checkoutPage.itemPrices).toHaveText(items.map((p) => formatPrice(p.price)));
    await expect(checkoutPage.itemTotalLabel).toHaveText(/^Item total: \$/);
    const itemTotal = await checkoutPage.getAmount(checkoutPage.itemTotalLabel);
    expect(itemTotal).toBeCloseTo(sum, 2);
  });

  const pricesCases = [
    [priceCarts.twoTShirts, '3.2.1'],
    [priceCarts.onesieOnly, '3.2.2'],
    [priceCarts.allSixItems, '3.2.3'],
  ] as const;

  for (const [cart, planId] of pricesCases) {
    test(`should show Tax as 8 percent of Item total and Total as Item total plus Tax when the cart has ${cart.label} @smoke @e2e`, { annotation: { type: 'test-plan', description: `e2e-${planId}` } }, async () => {
      const itemTotal = sumPrices(cart.items);
      const tax = Math.round(itemTotal * TAX_RATE * 100) / 100;
      const total = itemTotal + tax;

      // 1. (beforeEach: login) add every product of the cart, open cart, checkout, fill customer data, continue
      await goToOverview(cart.items);
      await expect(checkoutPage.items).toHaveCount(cart.items.length);

      // 2. Compare the Item total, Tax and Total labels with the values computed from test data
      await expect(checkoutPage.itemTotalLabel).toHaveText(/^Item total: \$/);
      const parsedItemTotal = await checkoutPage.getAmount(checkoutPage.itemTotalLabel);
      expect(parsedItemTotal).toBeCloseTo(itemTotal, 2);
      await expect(checkoutPage.taxLabel).toHaveText(`Tax: ${formatPrice(tax)}`);
      await expect(checkoutPage.totalLabel).toHaveText(`Total: ${formatPrice(total)}`);
      const parsedTax = await checkoutPage.getAmount(checkoutPage.taxLabel);
      const parsedTotal = await checkoutPage.getAmount(checkoutPage.totalLabel);
      expect(parsedTotal).toBeCloseTo(parsedItemTotal + parsedTax, 2);
    });
  }

  test('should show Item total with 2 decimals when the item prices sum to a floating-point artifact @regression @e2e', { annotation: [{ type: 'test-plan', description: 'e2e-3.3' }, { type: 'issue', description: knownIssues.itemTotalDecimals }] }, async () => {
    const items = floatArtifactCart;
    const sum = sumPrices(items);

    // 1. (beforeEach: login) add the float artifact cart, open cart, checkout, fill customer data, continue
    await goToOverview(items);
    await expect(checkoutPage.items).toHaveCount(items.length);

    // 2. Read the Item total label
    // Known issue from here on: a failure before this line is a real failure
    test.fail(true, knownIssues.itemTotalDecimals);
    await expect(checkoutPage.itemTotalLabel).toHaveText(`Item total: ${formatPrice(sum)}`);
  });
});

test.describe('Checkout validation', () => {
  test('should show First Name required error when first name is empty @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-4.1.1' } }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; leave First Name empty and click Continue
    await goToStepOne();
    await checkoutPage.fillInformation('', customer.lastName, customer.postalCode);
    await checkoutPage.continueCheckout();
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.firstNameRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);

    // 2. Dismiss the error banner
    await checkoutPage.errorDismissButton.click();
    await expect(checkoutPage.errorMessage).toHaveCount(0);
  });

  test('should show Last Name required error when last name is empty @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-4.1.2' } }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; leave Last Name empty and click Continue
    await goToStepOne();
    await checkoutPage.fillInformation(customer.firstName, '', customer.postalCode);
    await checkoutPage.continueCheckout();
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.lastNameRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);
    await expect(checkoutPage.firstNameInput).toHaveValue(customer.firstName);
    await expect(checkoutPage.postalCodeInput).toHaveValue(customer.postalCode);
  });

  test('should show Postal Code required error when postal code is empty @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-4.1.3' } }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; leave Postal Code empty and click Continue
    await goToStepOne();
    await checkoutPage.fillInformation(customer.firstName, customer.lastName, '');
    await checkoutPage.continueCheckout();
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.postalCodeRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });

  test('should show the First Name required error first when all checkout fields are empty @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-4.2' } }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; click Continue with all fields empty
    await goToStepOne();
    await checkoutPage.continueCheckout();
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.firstNameRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });

  test('should show First Name required error when first name contains only whitespace @regression @e2e', { annotation: [{ type: 'test-plan', description: 'e2e-4.3.1' }, { type: 'issue', description: knownIssues.whitespaceAccepted }] }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; First Name is whitespace only, click Continue
    await goToStepOne();
    await checkoutPage.fillInformation(whitespaceOnly, customer.lastName, customer.postalCode);
    await checkoutPage.continueCheckout();
    // Known issue from here on: a failure before this line is a real failure
    test.fail(true, knownIssues.whitespaceAccepted);
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.firstNameRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });

  test('should show Last Name required error when last name contains only whitespace @regression @e2e', { annotation: [{ type: 'test-plan', description: 'e2e-4.3.2' }, { type: 'issue', description: knownIssues.whitespaceAccepted }] }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; Last Name is whitespace only, click Continue
    await goToStepOne();
    await checkoutPage.fillInformation(customer.firstName, whitespaceOnly, customer.postalCode);
    await checkoutPage.continueCheckout();
    // Known issue from here on: a failure before this line is a real failure
    test.fail(true, knownIssues.whitespaceAccepted);
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.lastNameRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });

  test('should show Postal Code required error when postal code contains only whitespace @regression @e2e', { annotation: [{ type: 'test-plan', description: 'e2e-4.3.3' }, { type: 'issue', description: knownIssues.whitespaceAccepted }] }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; Postal Code is whitespace only, click Continue
    await goToStepOne();
    await checkoutPage.fillInformation(customer.firstName, customer.lastName, whitespaceOnly);
    await checkoutPage.continueCheckout();
    // Known issue from here on: a failure before this line is a real failure
    test.fail(true, knownIssues.whitespaceAccepted);
    await expect(checkoutPage.errorMessage).toHaveText(checkoutErrors.postalCodeRequired);
    await expect(page).toHaveURL(/checkout-step-one\.html/);
  });

  test('should continue to the overview and not cancel the checkout when Enter is pressed in a checkout field @regression @e2e', { annotation: [{ type: 'test-plan', description: 'e2e-4.4' }, { type: 'issue', description: knownIssues.enterCancels }] }, async ({ page }) => {
    // 1. (beforeEach: login) add the backpack, open the cart, click Checkout; fill all fields with valid customer data
    await goToStepOne();
    await checkoutPage.fillInformation(customer.firstName, customer.lastName, customer.postalCode);

    // Deliberate: this is the only test that presses Enter (it exercises the known Enter-activates-Cancel bug)
    await checkoutPage.postalCodeInput.press('Enter');
    // Known issue from here on: a failure before this line is a real failure
    test.fail(true, knownIssues.enterCancels);
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.title).toHaveText(pageTitles.overview);
    await expect(page).not.toHaveURL(/cart\.html/);
  });
});

test.describe('Cancel', () => {
  test('should return to the cart and keep its items when Cancel is clicked on checkout step one @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-5.1' } }, async ({ page }) => {
    const items = [products.backpack, products.onesie];

    // 1. (beforeEach: login) add backpack and onesie, open the cart, click Checkout
    await goToStepOne(items);
    await expect(page).toHaveURL(/checkout-step-one\.html/);

    // 2. Type the first name and click Cancel
    await checkoutPage.firstNameInput.fill(customer.firstName);
    await checkoutPage.cancel();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.title).toHaveText(pageTitles.cart);
    await expect(cartPage.items).toHaveCount(items.length);
    await expect(cartPage.itemNames).toHaveText(items.map((p) => p.name));
    await expect(cartPage.itemPrices).toHaveText(items.map((p) => formatPrice(p.price)));
    await expect(cartPage.cartBadge).toHaveText(String(items.length));
  });

  test('should return to the inventory and keep the cart items when Cancel is clicked on checkout step two @regression @e2e', { annotation: { type: 'test-plan', description: 'e2e-5.2' } }, async ({ page }) => {
    const item = products.backpack;

    // 1. (beforeEach: login) add the backpack, open the cart, checkout, fill customer data, continue, click Cancel
    await goToOverview([item]);
    await checkoutPage.cancel();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.title).toHaveText(pageTitles.inventory);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await expect(inventoryPage.removeButton(item.slug)).toBeVisible();
  });
});
