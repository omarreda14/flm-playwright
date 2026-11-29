import { Page, expect } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    // The marketing site's "Login" link points here and redirects to /sign-in.
    await this.page.goto('/?action=login');
    await expect(this.page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  }

  async login(email: string, password: string) {
    await this.page.getByPlaceholder('Enter Your Email').fill(email);
    await this.page.getByPlaceholder('Enter Your Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(this.page).toHaveURL(/\/recipes/);
  }
}
