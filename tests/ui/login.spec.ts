import {test, expect} from '@playwright/test';

test('should log in when valid credentials are submitted @smoke @ui', async ({ page }) => {
    await page.goto('/'); // open login page
    await page.getByTestId('username').fill('standard_user'); // type username
    await page.getByTestId('password').fill('secret_sauce'); // type password
    await page.getByTestId('login-button').click(); //click login button
    // expected result: new page has opened with the inventory page and the title is "Products"
    await expect(page).toHaveURL(/inventory/);
    await expect(page.getByTestId('title')).toHaveText('Products');
});

test('should show locked out error message when locked out user logs in @smoke @ui', async ({ page }) => {
    await page.goto('/'); // open login page
    await page.getByTestId('username').fill('locked_out_user'); // type username
    await page.getByTestId('password').fill('secret_sauce'); // type password
    await page.getByTestId('login-button').click(); //click login button

    // expected result: error message is displayed with the text "Epic sadface: Sorry, this user has been locked out."
    await expect(page.getByTestId('error')).toHaveText('Epic sadface: Sorry, this user has been locked out.');
    await expect(page).not.toHaveURL(/inventory/);
});