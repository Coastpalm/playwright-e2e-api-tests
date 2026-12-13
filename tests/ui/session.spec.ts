import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { users, PASSWORD } from '../../test-data/users';
import { messages } from '../../test-data/messages';

let loginPage: LoginPage;
let inventoryPage: InventoryPage;

test.beforeEach(async ({ page }) => {
  loginPage = new LoginPage(page);
  inventoryPage = new InventoryPage(page);
  await loginPage.goto();
});

test('should return to login page with empty fields when user logs out @smoke @ui', { annotation: { type: 'test-plan', description: '1.4' } }, async ({ page }) => {
  // 1. Log in as standard_user, click Open Menu, click Logout
  await loginPage.login(users.standard, PASSWORD);
  await expect(page).toHaveURL(/inventory/);
  await expect(inventoryPage.title).toHaveText('Products');

  await inventoryPage.logout();
  await expect(page).toHaveURL(/saucedemo\.com\/$/);
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.usernameInput).toHaveValue('');
  await expect(loginPage.passwordInput).toHaveValue('');
});

test('should show not logged in error when /inventory.html is opened without login @smoke @ui', { annotation: { type: 'test-plan', description: '1.16' } }, async () => {
  // 1. In a fresh context navigate directly to /inventory.html
  await inventoryPage.goto();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.errorMessage).toHaveText(messages.notLoggedIn);
  await expect(inventoryPage.inventoryList).toBeHidden();
});

test('should block access to inventory when browser Back is used after logout @regression @ui', { annotation: { type: 'test-plan', description: '1.17' } }, async ({ page }) => {
  // 1. Log in as standard_user, log out, press browser Back
  await loginPage.login(users.standard, PASSWORD);
  await inventoryPage.logout();
  await page.goBack();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.errorMessage).toHaveText(messages.notLoggedIn);
  await expect(inventoryPage.inventoryList).toBeHidden();
});

test('should stay logged in when the inventory page is reloaded @regression @ui', { annotation: { type: 'test-plan', description: '1.19' } }, async ({ page }) => {
  // 1. Log in as standard_user
  await loginPage.login(users.standard, PASSWORD);
  await expect(page).toHaveURL(/inventory/);
  await expect(inventoryPage.title).toHaveText('Products');

  // 2. Reload the page
  await page.reload();
  await expect(page).toHaveURL(/inventory/);
  await expect(inventoryPage.title).toHaveText('Products');
  await expect(inventoryPage.inventoryList).toBeVisible();
  await expect(loginPage.loginButton).toBeHidden();
  await expect(loginPage.errorMessage).toBeHidden();
});
