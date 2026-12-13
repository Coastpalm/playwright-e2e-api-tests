import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { users, PASSWORD, invalid, caseVariants, whitespaceVariants, unsafeInputs } from '../../test-data/users';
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

for (const user of ['problem', 'glitch', 'error', 'visual'] as const) {
  test(`should log in successfully when ${users[user]} is used @regression @ui`, async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Log in via UI with secret_sauce
    await loginPage.login(users[user], PASSWORD);
    await expect(page).toHaveURL(/inventory/);
    await expect(page.getByTestId('title')).toHaveText('Products');
  });
}

test('should log in when Enter key is pressed in the password field @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Fill valid standard_user credentials and press Enter in the password field instead of clicking Login
  await loginPage.submitWithEnter(users.standard, PASSWORD);
  await expect(page).toHaveURL(/inventory/);
  await expect(page.getByTestId('title')).toHaveText('Products');
});

test('should show login form with masked password and credentials hint when page loads @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);

  // 1. Open /
  await loginPage.goto();
  await expect(page).toHaveTitle('Swag Labs');
  await expect(loginPage.usernameInput).toBeVisible();
  await expect(loginPage.passwordInput).toBeVisible();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
  await expect(loginPage.credentialsPanel).toBeVisible();
  await expect(loginPage.passwordHintPanel).toBeVisible();
  await expect(loginPage.errorMessage).toBeHidden();
});

test('should show username required error when both fields are empty @smoke @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Click Login with both fields empty
  await loginPage.loginButton.click();
  await expect(loginPage.errorMessage).toHaveText(messages.usernameRequired);
  await expect(page).not.toHaveURL(/inventory/);
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.errorIcons).toHaveCount(2);
  await expect(loginPage.usernameInput).toContainClass('error');
  await expect(loginPage.passwordInput).toContainClass('error');
});

test('should show username required error when username is empty and password is filled @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Fill only password (secret_sauce), click Login
  await loginPage.passwordInput.fill(PASSWORD);
  await loginPage.loginButton.click();
  await expect(loginPage.errorMessage).toHaveText(messages.usernameRequired);
  await expect(page).not.toHaveURL(/inventory/);
  await expect(loginPage.loginButton).toBeVisible();
});

test('should show password required error when password is empty and username is filled @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Fill only username standard_user, click Login
  await loginPage.usernameInput.fill(users.standard);
  await loginPage.loginButton.click();
  await expect(loginPage.errorMessage).toHaveText(messages.passwordRequired);
  await expect(page).not.toHaveURL(/inventory/);
  await expect(loginPage.loginButton).toBeVisible();
});

test('should show invalid credentials error when username does not exist @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Enter invalid_user with secret_sauce, click Login
  await loginPage.login(invalid.username, PASSWORD);
  await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
  await expect(page).not.toHaveURL(/inventory/);
});

test('should show invalid credentials error when password is wrong @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Enter standard_user with wrong_password, click Login
  await loginPage.login(users.standard, invalid.password);
  await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
  await expect(page).not.toHaveURL(/inventory/);
});

test.describe('should reject login when username or password has different letter case', () => {
  test('should reject login when username is all uppercase @regression @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Enter STANDARD_USER with secret_sauce, click Login
    await loginPage.login(caseVariants.usernameUppercase, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('should reject login when username is in mixed case @regression @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Enter Standard_User with secret_sauce, click Login
    await loginPage.login(caseVariants.usernameMixedCase, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('should reject login when password is all uppercase @regression @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Enter standard_user with SECRET_SAUCE, click Login
    await loginPage.login(users.standard, caseVariants.passwordUppercase);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    await expect(loginPage.loginButton).toBeVisible();
  });
});

test.describe('should reject login when username or password has leading or trailing whitespace', () => {
  test('should reject login when username has leading whitespace @regression @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Enter ' standard_user' with 'secret_sauce', click Login
    await loginPage.login(whitespaceVariants.usernameLeading, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('should reject login when username has trailing whitespace @regression @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Enter 'standard_user ' with 'secret_sauce', click Login
    await loginPage.login(whitespaceVariants.usernameTrailing, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('should reject login when password has trailing whitespace @regression @ui', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Enter 'standard_user' with 'secret_sauce ', click Login
    await loginPage.login(users.standard, whitespaceVariants.passwordTrailing);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    await expect(loginPage.loginButton).toBeVisible();
  });
});

test('should hide error banner and field error icons when dismiss button is clicked @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Click Login with empty fields to trigger error
  await loginPage.loginButton.click();
  await expect(loginPage.errorMessage).toBeVisible();
  await expect(loginPage.errorIcons).toHaveCount(2);
  await expect(loginPage.usernameInput).toContainClass('error');
  await expect(loginPage.passwordInput).toContainClass('error');

  // 2. Click getByTestId('error-button')
  await loginPage.dismissError();
  await expect(loginPage.errorMessage).toBeHidden();
  await expect(loginPage.errorIcons).toHaveCount(0);
  await expect(loginPage.usernameInput).not.toContainClass('error');
  await expect(loginPage.passwordInput).not.toContainClass('error');
  await loginPage.usernameInput.fill(users.standard);
  await expect(loginPage.usernameInput).toHaveValue(users.standard);
});

test('should clear previous error and log in when valid credentials are entered after a failed attempt @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // 1. Submit wrong password to get error, then correct password and click Login
  await loginPage.login(users.standard, invalid.password);
  await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
  await loginPage.passwordInput.fill(PASSWORD);
  await loginPage.loginButton.click();
  await expect(page).toHaveURL(/inventory/);
  await expect(page.getByTestId('title')).toHaveText('Products');
});

test.describe('should not execute or break the page when special characters or very long input are submitted', () => {
  test('should reject login without executing script when username contains an HTML script tag @regression @ui', async ({ page }) => {
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Submit username '<script>alert(1)</script>' with any password
    await loginPage.login(unsafeInputs.scriptTag, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    expect(dialogs).toHaveLength(0);
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loginPage.loginButton).toBeEnabled();
  });

  test('should reject login when username is a 500-character string @regression @ui', async ({ page }) => {
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Submit a 500-char string as username with any password
    await loginPage.login(unsafeInputs.longString, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    expect(dialogs).toHaveLength(0);
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loginPage.loginButton).toBeEnabled();
  });

  test('should reject login when username contains an SQL-like string @regression @ui', async ({ page }) => {
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // 1. Submit username "' OR 1=1 --" with any password
    await loginPage.login(unsafeInputs.sqlLike, PASSWORD);
    await expect(loginPage.errorMessage).toHaveText(messages.invalidCredentials);
    await expect(page).not.toHaveURL(/inventory/);
    expect(dialogs).toHaveLength(0);
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loginPage.loginButton).toBeEnabled();
  });
});

test('should move focus from username to password to login button when Tab is pressed @regression @ui', async ({ page }) => {
  const loginPage = new LoginPage(page);

  // 1. Open / and click the username input
  await loginPage.goto();
  await loginPage.usernameInput.click();
  await expect(loginPage.usernameInput).toBeFocused();

  // 2. Press Tab
  await page.keyboard.press('Tab');
  await expect(loginPage.passwordInput).toBeFocused();

  // 3. Press Tab again
  await page.keyboard.press('Tab');
  await expect(loginPage.loginButton).toBeFocused();
});