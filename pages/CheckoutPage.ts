import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Checkout flow: step one (/checkout-step-one.html), overview (/checkout-step-two.html)
 * and complete (/checkout-complete.html). Fields are grouped by step.
 */
export class CheckoutPage {
    readonly page: Page;
    readonly title: Locator;
    readonly cancelButton: Locator;
    readonly cartBadge: Locator;

    // Step one: your information
    readonly firstNameInput: Locator;
    readonly lastNameInput: Locator;
    readonly postalCodeInput: Locator;
    readonly continueButton: Locator;
    readonly errorMessage: Locator;
    readonly errorDismissButton: Locator;

    // Step two: overview
    readonly items: Locator;
    readonly itemNames: Locator;
    readonly itemPrices: Locator;
    readonly paymentInfoValue: Locator;
    readonly shippingInfoValue: Locator;
    readonly itemTotalLabel: Locator;
    readonly taxLabel: Locator;
    readonly totalLabel: Locator;
    readonly finishButton: Locator;

    // Complete
    readonly completeHeader: Locator;
    readonly completeText: Locator;
    readonly ponyImage: Locator;
    readonly backHomeButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.title = page.getByTestId('title');
        this.cancelButton = page.getByTestId('cancel');
        this.cartBadge = page.getByTestId('shopping-cart-badge');

        this.firstNameInput = page.getByTestId('firstName');
        this.lastNameInput = page.getByTestId('lastName');
        this.postalCodeInput = page.getByTestId('postalCode');
        this.continueButton = page.getByTestId('continue');
        this.errorMessage = page.getByTestId('error');
        this.errorDismissButton = page.getByTestId('error-button');

        this.items = page.getByTestId('inventory-item');
        this.itemNames = page.getByTestId('inventory-item-name');
        this.itemPrices = page.getByTestId('inventory-item-price');
        this.paymentInfoValue = page.getByTestId('payment-info-value');
        this.shippingInfoValue = page.getByTestId('shipping-info-value');
        this.itemTotalLabel = page.getByTestId('subtotal-label');
        this.taxLabel = page.getByTestId('tax-label');
        this.totalLabel = page.getByTestId('total-label');
        this.finishButton = page.getByTestId('finish');

        this.completeHeader = page.getByTestId('complete-header');
        this.completeText = page.getByTestId('complete-text');
        this.ponyImage = page.getByTestId('pony-express');
        this.backHomeButton = page.getByTestId('back-to-products');
    }

    /**
     * Fills each field and retries until it holds its value.
     * Why: the site's react-burger-menu calls document.activeElement.blur() in an effect that runs
     * a few ms after each page renders. If a fill starts in that window (seen on WebKit), the field
     * is blurred right after focus and the typed text is lost while fill() still reports success.
     */
    async fillInformation(firstName: string, lastName: string, postalCode: string) {
        const fields: [Locator, string][] = [
            [this.firstNameInput, firstName],
            [this.lastNameInput, lastName],
            [this.postalCodeInput, postalCode],
        ];
        for (const [input, value] of fields) {
            await expect(async () => {
                await input.fill(value);
                await expect(input).toHaveValue(value, { timeout: 1000 });
            }).toPass({ timeout: 5000 });
        }
    }

    /** Clicks Continue. Never press Enter: it activates Cancel (known site bug). */
    async continueCheckout() {
        await this.continueButton.click();
    }

    async cancel() {
        await this.cancelButton.click();
    }

    async finish() {
        await this.finishButton.click();
    }

    async backHome() {
        await this.backHomeButton.click();
    }

    /** Number after '$' in a label such as 'Tax: $2.40'. Assert the label is visible before calling. */
    async getAmount(label: Locator): Promise<number> {
        const text = (await label.textContent()) ?? '';
        const match = text.match(/\$(\d+(\.\d+)?)/);
        if (!match) throw new Error(`No amount in "${text}"`);
        return Number(match[1]);
    }
}
