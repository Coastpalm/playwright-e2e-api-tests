export type Product = { slug: string; name: string; price: number };

/** SauceDemo catalogue as observed on 2026-12-15. slug = data-test suffix of add-to-cart-<slug> / remove-<slug>. */
export const products = {
  backpack: { slug: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', price: 29.99 },
  bikeLight: { slug: 'sauce-labs-bike-light', name: 'Sauce Labs Bike Light', price: 9.99 },
  boltTShirt: { slug: 'sauce-labs-bolt-t-shirt', name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  fleeceJacket: { slug: 'sauce-labs-fleece-jacket', name: 'Sauce Labs Fleece Jacket', price: 49.99 },
  onesie: { slug: 'sauce-labs-onesie', name: 'Sauce Labs Onesie', price: 7.99 },
  redTShirt: { slug: 'test.allthethings()-t-shirt-(red)', name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
} as const satisfies Record<string, Product>;

export const TAX_RATE = 0.08;

/** Price as the site displays it, e.g. 29.99 -> '$29.99', 10.5 -> '$10.50'. */
export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

/** Carts for scenario 3.2 (one cart = one test). */
export const priceCarts = {
  twoTShirts: { label: 'two t-shirts', items: [products.boltTShirt, products.redTShirt] },
  onesieOnly: { label: 'only the onesie', items: [products.onesie] },
  allSixItems: { label: 'all six items', items: Object.values(products) },
} as const;

/** Cart whose price sum is a floating-point artifact (29.99 + 9.99 + 7.99 + 49.99), for scenarios 3.1 and 3.3. */
export const floatArtifactCart = [products.backpack, products.bikeLight, products.onesie, products.fleeceJacket] as const;
