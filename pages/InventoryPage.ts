import { type Page, type Locator } from '@playwright/test';

export class InventoryPage {
    readonly page: Page;
    readonly title: Locator;
    readonly inventoryList: Locator;
    readonly menuButton: Locator;
    readonly logoutLink: Locator;

    constructor(page: Page) {
        this.page = page;
        this.title = page.getByTestId('title');
        this.inventoryList = page.getByTestId('inventory-list');
        this.menuButton = page.getByRole('button', { name: 'Open Menu' });
        this.logoutLink = page.getByTestId('logout-sidebar-link');
    }

    async goto() {
        await this.page.goto('/inventory.html');
    }

    async logout() {
        await this.menuButton.click();
        await this.logoutLink.click();
    }
}
