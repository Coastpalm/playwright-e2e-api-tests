import { type Page, type Locator } from '@playwright/test';

export class CartPage {
    readonly page: Page;
    readonly title: Locator;
    readonly cartList: Locator;
    readonly items: Locator;
    readonly itemNames: Locator;
    readonly itemPrices: Locator;
    readonly itemQuantities: Locator;
    readonly continueShoppingButton: Locator;
    readonly checkoutButton: Locator;
    readonly cartBadge: Locator;

    constructor(page: Page) {
        this.page = page;
        this.title = page.getByTestId('title');
        this.cartList = page.getByTestId('cart-list');
        this.items = page.getByTestId('inventory-item');
        this.itemNames = page.getByTestId('inventory-item-name');
        this.itemPrices = page.getByTestId('inventory-item-price');
        this.itemQuantities = page.getByTestId('item-quantity');
        this.continueShoppingButton = page.getByTestId('continue-shopping');
        this.checkoutButton = page.getByTestId('checkout');
        // Absent (not '0') when the cart is empty
        this.cartBadge = page.getByTestId('shopping-cart-badge');
    }

    removeButton(slug: string): Locator {
        return this.page.getByTestId(`remove-${slug}`);
    }

    async goto() {
        await this.page.goto('/cart.html');
    }

    async removeItem(slug: string) {
        await this.removeButton(slug).click();
    }

    async continueShopping() {
        await this.continueShoppingButton.click();
    }

    async checkout() {
        await this.checkoutButton.click();
    }
}
