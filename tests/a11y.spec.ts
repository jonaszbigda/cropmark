import { test, expect, type Page } from '@playwright/test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');

async function analyse(page: Page) {
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (context: Document, options: unknown) => Promise<{ violations: Array<{ id: string; impact: string | null; help: string; nodes: Array<{ target: string[]; failureSummary?: string }> }> }> } }).axe;
    const result = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.slice(0, 5).map((node) => node.target.join(' ')),
    }));
  });
}

const publicPages = [
  '/',
  '/docs/',
  '/docs/components/',
  '/docs/components/divider/',
  '/docs/components/split-button/',
  '/docs/components/segmented/',
  '/docs/components/chip/',
  '/docs/components/kbd/',
  '/docs/components/skeleton/',
  '/docs/components/spinner/',
  '/docs/components/empty/',
  '/docs/components/sparkline/',
  '/docs/components/bar-chart/',
  '/docs/components/heatmap/',
  '/docs/components/stacked-bar/',
  '/docs/components/code-block/',
  '/docs/components/tag-input/',
  '/docs/components/time-picker/',
  '/docs/components/button/',
  '/docs/components/tabs/',
  '/docs/components/accordion/',
  '/docs/components/menu/',
  '/docs/components/dialog/',
  '/docs/components/input/',
  '/docs/components/select/',
  '/docs/components/combobox/',
  '/docs/components/date-picker/',
  '/docs/components/date-range/',
  '/docs/components/number-input/',
  '/docs/components/file-upload/',
  '/docs/components/radio-group/',
  '/docs/components/textarea/',
  '/docs/components/slider/',
  '/docs/components/callout/',
  '/docs/components/table/',
  '/docs/components/avatar/',
  '/docs/components/pagination/',
  '/docs/components/breadcrumbs/',
  '/docs/components/progress/',
  '/docs/components/tooltip/',
  '/docs/components/popover/',
  '/docs/components/drawer/',
  '/docs/components/toast/',
  '/playground/',
  '/showcase/festival/',
];

test('public pages have no automated WCAG A/AA violations', async ({ page }) => {
  for (const path of publicPages) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelectorAll('[defer-hydration]').length === 0);
    const violations = await analyse(page);
    expect(violations, path).toEqual([]);
  }
});

test('dark documentation has no automated WCAG A/AA violations', async ({ page }) => {
  await page.goto('/docs/', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'dark';
  });
  await page.waitForTimeout(150);
  expect(await analyse(page)).toEqual([]);
});

test('open component states have no automated WCAG A/AA violations', async ({ page }) => {
  const gotoHydrated = async (path: string) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelectorAll('[defer-hydration]').length === 0);
  };

  await gotoHydrated('/docs/components/dialog/');
  await page.locator('[data-open-dialog="docs-dialog-demo"]').first().click();
  await expect(page.locator('#docs-dialog-demo')).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/menu/');
  const menu = page.locator('.menu-demo cm-menu').first();
  await menu.locator('[part="trigger"]').click();
  await expect(menu).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/combobox/');
  const combo = page.locator('#combobox-stage-demo');
  await combo.locator('[part="control"]').click();
  await combo.locator('[part="control"]').fill('har');
  await expect(combo).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/tag-input/');
  const tag = page.locator('#tag-input-demo');
  await tag.locator('[part="input"]').click();
  await expect(tag).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/date-picker/');
  const date = page.locator('#date-picker-demo');
  await date.locator('[part="control"]').click();
  await expect(date).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/time-picker/');
  const time = page.locator('#time-picker-demo');
  await time.locator('[part="control"]').click();
  await expect(time).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/drawer/');
  await page.locator('[data-open-drawer="drawer-filters-demo"]').first().click();
  await expect(page.locator('#drawer-filters-demo')).toHaveJSProperty('open', true);
  expect(await analyse(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await gotoHydrated('/docs/components/toast/');
  await page.locator('.toast-demo cm-button', { hasText: 'Sticky toast' }).click();
  await expect(page.locator('cm-toast').first()).toBeVisible();
  await page.waitForTimeout(250);
  expect(await analyse(page)).toEqual([]);
});

test('forced colours mode keeps borders and tile edges visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);

  await page.goto('/docs/components/button/', { waitUntil: 'networkidle' });
  const button = await page.locator('.demo-frame cm-button').first().evaluate((element) => {
    const base = element.shadowRoot?.querySelector<HTMLElement>('[part="base"]');
    if (!base) return null;
    const style = getComputedStyle(base);
    return { width: parseFloat(style.borderTopWidth), style: style.borderTopStyle };
  });
  expect(button).not.toBeNull();
  expect(button?.style).not.toBe('none');
  expect(button?.width ?? 0).toBeGreaterThan(0);

  await page.goto('/docs/', { waitUntil: 'networkidle' });
  const tileBorder = await page.locator('.edge-demo cm-tile').first().evaluate((element) => {
    const style = getComputedStyle(element);
    return { width: parseFloat(style.borderTopWidth), style: style.borderTopStyle };
  });
  expect(tileBorder.style).not.toBe('none');
  expect(tileBorder.width).toBeGreaterThan(0);
});
