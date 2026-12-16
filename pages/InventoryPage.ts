import { type Page, type Locator } from '@playwright/test';

export class InventoryPage {
    readonly page: Page;
    readonly title: Locator;
    readonly inventoryList: Locator;
    readonly menuButton: Locator;
    readonly logoutLink: Locator;
    readonly items: Locator;
    readonly cartLink: Locator;
    readonly cartBadge: Locator;

    constructor(page: Page) {
        this.page = page;
        this.title = page.getByTestId('title');
        this.inventoryList = page.getByTestId('inventory-list');
        this.menuButton = page.getByRole('button', { name: 'Open Menu' });
        this.logoutLink = page.getByTestId('logout-sidebar-link');
        this.items = page.getByTestId('inventory-item');
        this.cartLink = page.getByTestId('shopping-cart-link');
        // Absent (not '0') when the cart is empty
        this.cartBadge = page.getByTestId('shopping-cart-badge');
    }

    addButton(slug: string): Locator {
        return this.page.getByTestId(`add-to-cart-${slug}`);
    }

    removeButton(slug: string): Locator {
        return this.page.getByTestId(`remove-${slug}`);
    }

    itemPrice(slug: string): Locator {
        return this.items
            .filter({ has: this.addButton(slug).or(this.removeButton(slug)) })
            .getByTestId('inventory-item-price');
    }

    async goto() {
        await this.page.goto('/inventory.html');
    }

    async logout() {
        await this.menuButton.click();
        await this.logoutLink.click();
    }

    async addToCart(slug: string) {
        await this.addButton(slug).click();
    }

    async removeFromCart(slug: string) {
        await this.removeButton(slug).click();
    }

    async openCart() {
        await this.cartLink.click();
    }
}
