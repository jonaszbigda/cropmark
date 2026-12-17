/**
 * Captures the README screenshots from the production build.
 *
 * Usage:
 *   npm run build
 *   npm run readme:screenshots
 *
 * Writes apps/site/public/readme/hero.png and live-parts.png so they are
 * served at https://cropmark.dev/readme/... and embedded in README.md with
 * absolute URLs (which also works for the npm package README copy).
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '..');
const distIndex = resolve(root, 'apps/site/dist/index.html');
const outputDir = resolve(root, 'apps/site/public/readme');
const port = Number(process.env.README_SCREENSHOT_PORT ?? 4179);
const baseUrl = `http://127.0.0.1:${port}`;

if (!existsSync(distIndex)) {
  console.error('Missing apps/site/dist/index.html. Run `npm run build` first.');
  process.exit(1);
}

await mkdir(outputDir, { recursive: true });

const server = spawn(process.execPath, [resolve(root, 'scripts/serve-dist.mjs'), String(port)], {
  cwd: root,
  stdio: ['ignore', 'ignore', 'inherit'],
});

async function waitForServer() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await delay(100);
  }
  throw new Error(`Static server did not become ready at ${baseUrl}`);
}

let browser;
try {
  await waitForServer();
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
  });
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelectorAll('[defer-hydration]').length === 0);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);

  await page.locator('.hero').screenshot({ path: resolve(outputDir, 'hero.png') });
  // Element screenshots scroll the grid under the sticky header; hide fixed chrome for a clean grid shot.
  await page.addStyleTag({ content: '.site-header, .skip-link { display: none !important; }' });
  await page.locator('.parts__grid').screenshot({ path: resolve(outputDir, 'live-parts.png') });

  console.log('Captured README screenshots:');
  console.log(`  ${resolve(outputDir, 'hero.png')}`);
  console.log(`  ${resolve(outputDir, 'live-parts.png')}`);
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
