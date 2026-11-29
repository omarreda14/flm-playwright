import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

const authFile = '.auth/user.json';

// Scenario 1: log in. Credentials come only from environment variables.
setup('log in', async ({ page }) => {
  const email = process.env.FLM_EMAIL;
  const password = process.env.FLM_PASSWORD;
  if (!email || !password) {
    throw new Error('Set FLM_EMAIL and FLM_PASSWORD (see .env.example). They are never committed.');
  }
  const login = new LoginPage(page);
  await login.goto();
  await login.login(email, password);
  await expect(page.getByRole('heading', { name: /^Recipes/ })).toBeVisible();
  // Saved session only; .auth/ is git-ignored and no password is stored in it.
  await page.context().storageState({ path: authFile });
});
