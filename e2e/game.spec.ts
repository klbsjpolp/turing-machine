import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

const CODE = 'm9W9Ho_n_6TCSg'; // Solution 5-1-4

const openGame = async (page: Page) => {
  await page.goto(`?code=${CODE}`);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByTestId('puzzle-code')).toHaveText(CODE);
};

const analyzeFirstCard = async (page: Page) => {
  await page.getByRole('button', { name: /Analyser/ }).first().click();
  await expect(page.locator('.punch-card.used')).toHaveCount(1);
  await expect(page.locator('.punch-card.analyzing')).toHaveCount(0);
};

const propose = async (page: Page, ...digits: string[]) => {
  await page.getByRole('button', { name: 'Proposer la solution' }).click();
  const dialog = page.getByRole('dialog');
  for (const digit of digits) await dialog.getByRole('button', { name: digit, exact: true }).click();
  await dialog.getByRole('button', { name: 'Valider' }).click();
};

const expectAccessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.html} ${node.any.map(c => c.message)}`).join('\n')}`)).toEqual([]);
};

test('wins a game, then shows it in the statistics', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('response', response => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  page.on('request', request => !/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(request.url()) && problems.push(`External: ${request.url()}`));

  await openGame(page);
  await analyzeFirstCard(page);
  await propose(page, 'Saphir 5', 'Améthyste 4');

  await expect(page.getByRole('heading', { name: 'VICTOIRE!' })).toBeVisible();
  await expect(page.getByTestId('score')).toContainText('Résolu en 1 analyse et 1 manche.');
  await page.getByRole('button', { name: 'Statistiques' }).click();
  await expect(page.getByRole('row', { name: /Expert/ })).toContainText('1 / 1');
  expect(problems).toEqual([]);
});

test('resumes the game after a reload', async ({ page }) => {
  await openGame(page);
  await analyzeFirstCard(page);
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.punch-card.used')).toHaveCount(1);
});

test('gives the same daily challenge to two players', async ({ page, browser, baseURL }) => {
  const other = await (await browser.newContext({ baseURL })).newPage();
  const codes = await Promise.all([page, other].map(async player => {
    await player.goto('');
    await player.getByRole('button', { name: /Défi du jour/ }).click();
    return player.getByTestId('puzzle-code').textContent();
  }));
  expect(codes[0]).toBeTruthy();
  expect(codes[0]).toBe(codes[1]);
});

test('copies a link that opens the same puzzle', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openGame(page);
  await page.getByRole('button', { name: 'Copier le lien' }).click();
  await expect(page.getByRole('button', { name: 'Copié' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL(`?code=${CODE}`, 'http://127.0.0.1:4173/turing-machine/').href);
});

test('can be played with the keyboard', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: /Analyser/ }).first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.punch-card.used')).toHaveCount(1);

  await page.getByRole('button', { name: 'Proposer la solution' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Proposer la solution' })).toBeFocused();

  await page.getByRole('button', { name: 'Statistiques' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Statistiques' })).toBeFocused();

  await page.getByRole('button', { name: "Arrêt d'urgence" }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Révéler la solution' }).press('Enter');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: "ARRÊT D'URGENCE" })).toBeFocused();
});

test('starts the shared puzzle even when Enter is pressed twice', async ({ page }) => {
  await page.goto(`?code=${CODE}`);
  await page.getByRole('button', { name: 'Commencer' }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('puzzle-code')).toHaveText(CODE);
  await expect(page.locator('main')).toBeFocused();
});

test('has no accessibility violation on any screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expectAccessible(page);

  await openGame(page);
  await expectAccessible(page);
  await page.getByRole('button', { name: /Écarter la règle A/ }).first().click();
  await page.getByRole('button', { name: 'Marquer Saphir 2 comme impossible' }).click();
  await analyzeFirstCard(page);
  await page.waitForTimeout(1000); // End of the flash
  await expectAccessible(page);

  await page.getByRole('button', { name: "Arrêt d'urgence" }).click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Révéler la solution' }).click();
  await expect(page.getByRole('heading', { name: "ARRÊT D'URGENCE" })).toBeVisible();
  await expectAccessible(page);
});

test('shows the first card without scrolling on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await openGame(page);
  await page.getByText('Comment jouer').click(); // Closes it, as after a first game
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const analyze = page.getByRole('button', { name: /Analyser/ }).first();
  const actionBar = page.getByRole('button', { name: 'Terminer la manche' });
  const [card, bar] = [(await analyze.boundingBox())!, (await actionBar.boundingBox())!];
  expect(card.y + card.height).toBeLessThan(bar.y);

  await page.getByRole('radio', { name: 'Journal' }).click();
  await expect(page.getByRole('heading', { name: 'Journal de bord' })).toBeVisible();
  await expect(analyze).toBeHidden();
});
