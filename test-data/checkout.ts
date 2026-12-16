export const customer = {
  firstName: 'John',
  lastName: 'Doe',
  postalCode: '12345',
} as const;

export const whitespaceOnly = '   ';

export const checkoutErrors = {
  firstNameRequired: 'Error: First Name is required',
  lastNameRequired: 'Error: Last Name is required',
  postalCodeRequired: 'Error: Postal Code is required',
} as const;

export const pageTitles = {
  inventory: 'Products',
  cart: 'Your Cart',
  stepOne: 'Checkout: Your Information',
  overview: 'Checkout: Overview',
  complete: 'Checkout: Complete!',
} as const;

export const overviewInfo = {
  payment: 'SauceCard #31337',
  shipping: 'Free Pony Express Delivery!',
} as const;

export const buttonTexts = {
  addToCart: 'Add to cart',
  remove: 'Remove',
  backHome: 'Back Home',
} as const;

export const confirmation = {
  header: 'Thank you for your order!',
  text: 'Your order has been dispatched, and will arrive just as fast as the pony can get there!',
} as const;

/** Known site bugs, used as 'issue' annotations on tests declared with test.fail(). */
export const knownIssues = {
  itemTotalDecimals:
    'Site bug: Item total is not formatted to 2 decimals; cart backpack + bike light + onesie + fleece jacket shows "Item total: $97.96000000000001"',
  whitespaceAccepted:
    'Site bug: whitespace-only value in a required checkout field is accepted and checkout continues to the overview',
  enterCancels:
    'Site bug: pressing Enter in a checkout field activates Cancel (first submit button in the form) and returns to the cart, losing the entered data',
} as const;
