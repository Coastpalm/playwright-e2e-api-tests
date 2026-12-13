import { type Page, type Locator } from '@playwright/test';

export class LoginPage {
    readonly page: Page;
    readonly usernameInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;
    readonly errorMessage: Locator;
    readonly errorDismissButton: Locator;
    readonly errorIcons: Locator;
    readonly credentialsPanel: Locator;
    readonly passwordHintPanel: Locator;

    constructor(page: Page) {
        this.page = page;
        this.usernameInput = page.getByTestId('username');
        this.passwordInput = page.getByTestId('password');
        this.loginButton = page.getByTestId('login-button');
        this.errorMessage = page.getByTestId('error');
        this.errorDismissButton = page.getByTestId('error-button');
        this.errorIcons = page.locator('svg.error_icon');
        this.credentialsPanel = page.getByTestId('login-credentials');
        this.passwordHintPanel = page.getByTestId('login-password');
}

async goto() {
    await this.page.goto('/');

}

async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
}

async submitWithEnter (username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.passwordInput.press('Enter');
}

async dismissError() {
    await this.errorDismissButton.click();
}
}