import { test as base } from '@playwright/test';
import { RecipesPage } from '../pages/RecipesPage';
import { RecipeBuilderPage } from '../pages/RecipeBuilderPage';

// One dedicated recipe, created once and reused on every run. The free demo account allows
// only a few recipes and cannot delete them, so we never create a new recipe per run and
// always leave this one empty. The provided sample recipe is not used because it already
// holds 9+ ingredients, so "no popup with 1 or 2 ingredients" could not be tested on it.
export const TEST_RECIPE = process.env.FLM_TEST_RECIPE ?? 'QA Automation Recipe';

export const test = base.extend<{ builder: RecipeBuilderPage }>({
  builder: async ({ page }, use) => {
    const recipes = new RecipesPage(page);
    if (!(await recipes.exists(TEST_RECIPE))) await recipes.create(TEST_RECIPE);
    await recipes.open(TEST_RECIPE);
    const builder = new RecipeBuilderPage(page);
    await builder.waitReady();
    await builder.closePopupIfShown();
    await builder.removeAllIngredients(); // known starting state
    await use(builder);
    // Scenario 6: clean up even when the test failed.
    await builder.closePopupIfShown();
    await builder.removeAllIngredients();
    await builder.save();
  },
});
export { expect } from '@playwright/test';
