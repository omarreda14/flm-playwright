import { test, expect } from '../fixtures/testRecipe';
import { DEMO_POPUP_TEXT, IngredientLine } from '../pages/RecipeBuilderPage';

const WHEAT: IngredientLine = { name: 'wheat flour', pick: /Wheat flour, white, all-purpose/, amount: 100 };
// Suggestions render as "<database code>\n<name>" with surrounding whitespace, e.g.
// "12061\n   Nuts, almonds\n   ". So patterns must not be anchored with ^ at the start, and
// "$" only works after allowing trailing whitespace (\s*). The end anchor keeps the plain
// "Nuts, almonds" apart from "Nuts, almonds, dry roasted...".
const MILK: IngredientLine = { name: 'milk', pick: /Milk, whole, 3\.25% milkfat/, amount: 250 };
const ALMONDS: IngredientLine = { name: 'almonds', pick: /Nuts, almonds\s*$/, amount: 50 };

test.describe('Free demo recipe', () => {
  // Scenarios 3 and 4: three allergen ingredients; the popup appears only at the third.
  test('adds 3 allergen ingredients; popup appears only at 3', async ({ page, builder }) => {
    const lines = [WHEAT, MILK, ALMONDS];
    for (const [i, line] of lines.entries()) {
      await builder.addIngredient(line);
      await page.waitForLoadState('networkidle');
      if (i < 2) await expect(builder.popup()).toBeHidden(); // with 1 and 2 ingredients
    }
    await expect(builder.popup()).toBeVisible(); // with 3 ingredients
    await expect(builder.popup()).toContainText(DEMO_POPUP_TEXT); // the dialog also holds a bullet list

    await builder.closePopupIfShown();
    for (const line of lines) expect(await builder.readAmount(line.pick)).toBe(line.amount);
  });

  // Scenario 5: close the popup and check what the user can still do. Never clicks Subscribe.
  test('after closing the popup the recipe is still editable', async ({ page, builder }) => {
    for (const line of [WHEAT, MILK, ALMONDS]) await builder.addIngredient(line);
    await expect(builder.popup()).toBeVisible();
    await builder.closePopupIfShown();

    await expect(builder.popup()).toBeHidden();
    await expect(builder.addInput()).toBeEnabled(); // can still add
    const amount = builder.filledRows().first().locator('td.amount-cell input');
    await amount.fill('120');
    await expect(amount).toHaveValue('120'); // can still edit
    await expect(page.getByText('Nutrition Facts').first()).toBeVisible(); // label still shown
  });
});
