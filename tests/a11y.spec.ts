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
