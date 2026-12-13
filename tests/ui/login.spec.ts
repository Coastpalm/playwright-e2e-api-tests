import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { users, PASSWORD } from '../../test-data/users';
import { messages } from '../../test-data/messages';

test('should log in when valid credentials are submitted @smoke @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(users.standard, PASSWORD);

  await expect(page).toHaveURL(/inventory/);
  await expect(page.getByTestId('title')).toHaveText('Products');
});

test('should show locked out error when locked_out_user logs in @smoke @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(users.locked, PASSWORD);

  await expect(loginPage.errorMessage).toHaveText(messages.lockedOut);
  await expect(page).not.toHaveURL(/inventory/);
});