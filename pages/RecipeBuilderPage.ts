import { Locator, Page, expect } from '@playwright/test';

export const DEMO_POPUP_TEXT =
  'You are using the free demo version, Subscribe to unlock your recipe and create many more!';

export interface IngredientLine {
  name: string; // text typed into the search box
  pick: RegExp; // which suggestion to choose, also used to find the row afterwards
  amount: number;
}

export class RecipeBuilderPage {
  constructor(private readonly page: Page) {}

  // ---- locators ----
  /** Rows that already hold an ingredient. The "Add Ingredient", "Gross Totals" and
   *  "Recipe Yield" rows all carry the class `special-row`; real ingredient rows do not. */
  filledRows(): Locator {
    return this.page
      .locator('table.table tbody tr:not(.special-row)')
      .filter({ has: this.page.locator('td.ingredient-column') });
  }
  /** The empty search box at the bottom of the table. NOTE: every filled row's name input
   *  also keeps the placeholder "Add Ingredient", so getByPlaceholder(...).first() would
   *  hit the first FILLED row and overwrite it. The real add row is the one in `special-row`. */
  addInput(): Locator {
    return this.page.locator('table.table tbody tr.special-row input[placeholder="Add Ingredient"]');
  }
  /** The free-demo popup. It is a dialog named "Subscription modal" (seen in the page
   *  snapshot of a failed run); its title is plain text, not a heading, so a heading
   *  locator never matches and a "hidden" check on it would pass for the wrong reason. */
  popup(): Locator {
    return this.page.getByRole('dialog', { name: 'Subscription modal' });
  }
  private rowName(row: Locator): Locator {
    return row.locator('td.ingredient-column input.input');
  }

  // ---- actions ----
  async waitReady() {
    await expect(this.addInput()).toBeVisible();
  }

  async count(): Promise<number> {
    return this.filledRows().count();
  }

  async addIngredient(line: IngredientLine) {
    const before = await this.count();
    // Type like a user: the autocomplete opens its list on key events. A programmatic fill()
    // leaves the options in the DOM but hidden (seen in the trace: "element is not visible").
    const search = this.addInput();
    await search.click();
    await search.pressSequentially(line.name, { delay: 30 });
    const option = this.page
      .locator('table.table tbody tr.special-row a.dropdown-item')
      .filter({ hasText: line.pick })
      .first();
    await expect(option).toBeVisible();
    await option.click();
    await expect(this.filledRows()).toHaveCount(before + 1);

    const row = this.filledRows().last();
    const amount = row.locator('td.amount-cell input');
    await amount.fill(String(line.amount));
    await amount.blur();
  }

  /** Dismiss the free-demo popup if it is showing. Never clicks Subscribe. */
  async closePopupIfShown() {
    if (await this.popup().isVisible()) {
      await this.page.getByRole('button', { name: 'Continue Demo Recipe' }).click();
      await expect(this.popup()).toBeHidden();
    }
  }

  async save() {
    const save = this.page.getByRole('button', { name: 'Save', exact: true });
    if (await save.isVisible()) await save.click();
  }

  /** Remove every ingredient so the next run starts from a known (empty) state. */
  async removeAllIngredients() {
    for (let n = await this.count(); n > 0; n = await this.count()) {
      const row = this.filledRows().last();
      await row.locator('.actions-cell .mdi-dots-horizontal').click();
      await this.page.getByText('Delete', { exact: true }).last().click();
      await expect(this.filledRows()).toHaveCount(n - 1);
      await this.closePopupIfShown();
    }
  }

  /** Quantity as shown in a row, found by the ingredient name. */
  async readAmount(name: RegExp): Promise<number> {
    const rows = this.filledRows();
    for (let i = 0; i < (await rows.count()); i++) {
      const row = rows.nth(i);
      if (name.test(await this.rowName(row).inputValue())) {
        return Number(await row.locator('td.amount-cell input').inputValue());
      }
    }
    throw new Error(`No ingredient row matching ${name}`);
  }
}
