import { Page, expect } from '@playwright/test';

export class RecipesPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/recipes?page=1');
    await expect(this.page.getByRole('heading', { name: /^Recipes/ })).toBeVisible();
    // The list loads asynchronously; wait for the table body to have content.
    await expect(this.page.locator('table tbody tr').first()).toBeVisible();
  }

  recipeLink(name: string) {
    return this.page.getByRole('link', { name, exact: true });
  }

  async exists(name: string): Promise<boolean> {
    await this.goto();
    return (await this.recipeLink(name).count()) > 0;
  }

  /** Creates a recipe through the manual setup form (free accounts allow only a few). */
  async create(name: string, category = 'Baked Goods') {
    await this.page.goto('/recipes/new?mode=manual');
    await this.page.getByPlaceholder('Type your recipe name here').fill(name);
    await this.page.getByRole('button', { name: 'Select Category' }).click();
    await this.page.getByText(category, { exact: true }).first().click();
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(this.page).toHaveURL(/\/recipes\/\d+\//);
  }

  async open(name: string) {
    await this.goto();
    await this.recipeLink(name).click();
    await expect(this.page).toHaveURL(/\/recipes\/\d+\/label\/builder/);
  }
}
