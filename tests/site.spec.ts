import { test, expect, type Page } from '@playwright/test';

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

function toastWithHeading(page: Page, text: string) {
  return page.locator('cm-toast').filter({ has: page.locator('[part="heading"]', { hasText: text }) });
}

test.describe('landing page', () => {
  test('hydrates and runs the live parts', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.locator('h1')).toContainText('CUT THE');
    await expect(page.locator('.part')).toHaveCount(14);
    const githubIcon = await page.locator('.site-header .github-link').evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, border: style.borderTopWidth };
    });
    expect(githubIcon.background).toBe('rgba(0, 0, 0, 0)');
    expect(githubIcon.border).toBe('0px');
    await expect(page.locator('[defer-hydration]')).toHaveCount(0);

    // Tabs switch panels.
    const tabs = page.locator('.part-tabs');
    await tabs.locator('[slot="tab"][data-value="sat"]').click();
    await expect(tabs).toHaveJSProperty('value', 'sat');
    await expect(tabs.locator('[slot="panel"][data-value="fri"]')).toBeHidden();
    await expect(tabs.locator('[slot="panel"][data-value="sat"]')).toBeVisible();
    await expect(tabs.locator('[slot="panel"][data-value="sat"] cm-stat')).toHaveAttribute('value', '18');

    // Keyboard: arrow keys move focus and selection.
    await tabs.locator('[slot="tab"][data-value="sat"]').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(tabs).toHaveJSProperty('value', 'fri');

    // Switches and checkboxes are real controls.
    const motion = page.locator('.part--toggles cm-switch').nth(1);
    await motion.click();
    await expect(motion).toHaveJSProperty('checked', true);
    const grid = page.locator('.part--toggles cm-checkbox').first();
    await grid.click();
    await expect(grid).toHaveJSProperty('checked', false);

    // New v1.0 parts are live in the grid: tooltip, heatmap, skeleton, spinner, empty.
    const tooltip = page.locator('.part--actions cm-tooltip');
    await tooltip.locator('cm-button a').focus();
    await expect(tooltip.locator('[slot="tooltip"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#landing-heatmap [part="cell"]')).toHaveCount(24);
    await expect(page.locator('.part--loading [part="bar"]')).toHaveCount(3);
    await expect(page.locator('.part--loading cm-spinner [part="cell"]')).toHaveCount(4);
    await expect(page.locator('.part--empty [part="heading"]')).toHaveText('No acts on this stage');

    expect(errors).toEqual([]);
  });

  test('bundled fonts load locally without third-party font requests', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (request) => {
      if (/fonts\.(googleapis|gstatic)\.com|fontsource|jsdelivr|unpkg/.test(request.url())) external.push(request.url());
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const faces = await page.evaluate(() =>
      Array.from(document.fonts, (face) => ({ family: face.family, status: face.status })),
    );
    expect(faces.some((face) => face.family.includes('Archivo') && face.status === 'loaded')).toBe(true);
    expect(faces.some((face) => face.family.includes('IBM Plex Mono') && face.status === 'loaded')).toBe(true);
    const fontFiles = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((name) => name.endsWith('.woff2')),
    );
    expect(fontFiles.some((name) => name.includes('archivo'))).toBe(true);
    expect(fontFiles.some((name) => name.includes('ibm-plex-mono'))).toBe(true);
    expect(external).toEqual([]);
  });

  test('opens a dialog, closes with Escape and restores the page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const dialog = page.locator('#landing-dialog');
    const trigger = page.locator('[data-open-dialog="landing-dialog"]');

    await trigger.click();
    await expect(dialog).toHaveJSProperty('open', true);
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
    await expect(dialog.locator('dialog')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveJSProperty('open', false);
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
    // Focus returns to the button that opened it.
    await expect(trigger).toBeFocused();
  });

  test('menu opens in the top layer, selects with the keyboard and fires a toast', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const menu = page.locator('.part--menu cm-menu');
    const trigger = menu.locator('[part="trigger"]');

    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(menu).toHaveJSProperty('open', true);
    const panel = menu.locator('[part="panel"]');
    await expect(panel).toBeVisible();
    const panelBox = await panel.boundingBox();
    expect(panelBox?.width ?? 0).toBeGreaterThanOrEqual(224);

    // First enabled item is focused; ArrowDown + Enter selects JSON.
    await expect(menu.locator('[data-value]').first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(menu.locator('[part="trigger"]')).toBeFocused();

    const toast = toastWithHeading(page, 'Programme export queued');
    await expect(toast).toBeVisible();
    await expect(toast.locator('[part="message"]')).toContainText('JSON timetable selected');
    await toast.locator('[part="close"]').click();
    await expect(toast).toHaveCount(0);
  });

  test('form validates required input, submits and resets', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const form = page.locator('.mini-form');
    const submit = form.locator('cm-button[type="submit"]');

    await submit.click();
    await expect(form.locator('cm-input')).toHaveJSProperty('value', '');
    await expect(toastWithHeading(page, 'You are on the list')).toHaveCount(0);

    await form.locator('cm-input input').fill('ada@studio.com');
    await submit.click();
    const toast = toastWithHeading(page, 'You are on the list');
    await expect(toast.locator('[part="message"]')).toContainText('ada@studio.com');
    await expect(form.locator('cm-input')).toHaveJSProperty('value', '');
    await expect(form.locator('cm-input input')).toHaveValue('');
  });

  test('copies the install command and the snippet, with matching command and button heights', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const sizes = await page.locator('.install-tile__cmd').evaluate((row) => {
      const command = row.querySelector('code')!.getBoundingClientRect();
      const button = row.querySelector('cm-button')!.getBoundingClientRect();
      return { command: command.height, button: button.height, top: command.top, buttonTop: button.top };
    });
    expect(sizes.button).toBe(sizes.command);
    expect(sizes.buttonTop).toBe(sizes.top);
    expect(sizes.button).toBe(44);

    const copy = page.locator('.install-tile [data-copy-text]');
    await copy.click();
    await expect(page.locator('.install-tile .copy-label')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm install cropmark');

    const codeBlock = page.locator('[data-codeblock]').first();
    await codeBlock.locator('[data-copy-code]').click();
    await expect(codeBlock.locator('.copy-label')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('npm install cropmark');
  });
});

test.describe('component documentation', () => {
  const slugs = ['tile', 'divider', 'split-button', 'segmented', 'chip', 'kbd', 'skeleton', 'spinner', 'empty', 'sparkline', 'bar-chart', 'heatmap', 'stacked-bar', 'button', 'badge', 'avatar', 'stat', 'progress', 'table', 'callout', 'input', 'number-input', 'checkbox', 'switch', 'select', 'combobox', 'date-picker', 'date-range', 'radio-group', 'textarea', 'file-upload', 'slider', 'breadcrumbs', 'tabs', 'accordion', 'menu', 'pagination', 'dialog', 'drawer', 'popover', 'tooltip', 'toast', 'code-block', 'tag-input', 'time-picker'];

  test('all forty-five pages render, hydrate and pass their live example through', async ({ page }) => {
    const errors = trackErrors(page);
    for (const slug of slugs) {
      const response = await page.goto(`/docs/components/${slug}/`, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), slug).toBe(200);
      await expect(page.locator('h1'), slug).toBeVisible();
      await expect(page.locator('.demo-frame__body'), slug).toBeVisible();
      await page.waitForFunction(() => document.querySelectorAll('[defer-hydration]').length === 0);
      const undefinedElements = await page.evaluate(() =>
        [...document.querySelectorAll('*')]
          .filter((element) => element.tagName.startsWith('CM-') && !customElements.get(element.tagName.toLowerCase()))
          .map((element) => element.tagName),
      );
      expect(undefinedElements, slug).toEqual([]);
      await expect(page.locator('.docs-table').first(), slug).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('accordion is single-open and keyboard navigable', async ({ page }) => {
    await page.goto('/docs/components/accordion/', { waitUntil: 'networkidle' });
    const items = page.locator('.accordion-demo cm-accordion-item');
    await expect(items.nth(0)).toHaveJSProperty('open', true);

    await items.nth(2).locator('button').click();
    await expect(items.nth(0)).toHaveJSProperty('open', false);
    await expect(items.nth(2)).toHaveJSProperty('open', true);
    await expect(items.nth(2).locator('[role="region"]')).not.toHaveAttribute('inert', '');
    await expect(items.nth(0).locator('[role="region"]')).toHaveAttribute('inert', '');

    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(items.nth(0).locator('button')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(items.nth(0)).toHaveJSProperty('open', true);
    await expect(items.nth(2)).toHaveJSProperty('open', false);
  });

  test('checkbox takes part in native form validation', async ({ page }) => {
    await page.goto('/docs/components/checkbox/', { waitUntil: 'networkidle' });
    const form = page.locator('#checkbox-form-demo');
    const status = page.locator('[data-checkbox-form-status]');
    const submit = form.locator('cm-button');

    await submit.click();
    await expect(status).toHaveText('Submit empty to see required validation.');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);

    await form.locator('cm-checkbox').click();
    await submit.click();
    await expect(status).toHaveText('Submitted: terms accepted.');
  });

  test('tooltip opens on focus and closes on Escape', async ({ page }) => {
    await page.goto('/docs/components/tooltip/', { waitUntil: 'networkidle' });
    const tooltip = page.locator('cm-tooltip').first();
    const trigger = page.locator('.demo-icon-btn').first();
    await trigger.focus();
    await expect(tooltip.locator('[role="tooltip"]')).toBeVisible();
    expect(await trigger.getAttribute('aria-describedby')).toBe(await tooltip.locator('[role="tooltip"]').getAttribute('id'));
    await page.keyboard.press('Escape');
    await expect(tooltip.locator('[role="tooltip"]')).toBeHidden();
  });

  test('dialog fires open and close events for buttons, backdrop and Escape', async ({ page }) => {
    await page.goto('/docs/components/dialog/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const target = window as unknown as { __dialogEvents: string[] };
      target.__dialogEvents = [];
      const dialog = document.getElementById('docs-dialog-demo');
      dialog?.addEventListener('cm-dialog-open', () => target.__dialogEvents.push('open'));
      dialog?.addEventListener('cm-dialog-close', () => target.__dialogEvents.push('close'));
    });
    const dialog = page.locator('#docs-dialog-demo');
    const opener = page.locator('[data-open-dialog="docs-dialog-demo"]').first();

    await opener.click();
    await expect(dialog).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveJSProperty('open', false);
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toHaveJSProperty('open', true);
    await page.mouse.click(4, 500);
    await expect(dialog).toHaveJSProperty('open', false);

    await opener.click();
    await dialog.locator('[data-close-dialog]').last().click();
    await expect(dialog).toHaveJSProperty('open', false);

    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __dialogEvents: string[] }).__dialogEvents))
      .toEqual(['open', 'close', 'open', 'close', 'open', 'close']);
  });

  test('toast timers pause on hover and resume, sticky toasts stay', async ({ page }) => {
    await page.goto('/docs/components/toast/', { waitUntil: 'networkidle' });
    await page.locator('.toast-demo cm-button', { hasText: 'Sticky toast' }).click();
    const sticky = toastWithHeading(page, 'Pinned');
    await expect(sticky).toBeVisible();
    await expect(sticky.locator('.toast')).toHaveAttribute('role', 'status');

    // Create a short-lived toast using the already registered element.
    await page.evaluate(async () => {
      const host = document.querySelector('cm-toaster')!;
      const toast = document.createElement('cm-toast') as HTMLElement & { heading: string; duration: number };
      toast.heading = 'Short lived';
      toast.duration = 350;
      toast.setAttribute('tone', 'clay');
      toast.id = 'short-toast';
      host.append(toast);
    });
    const short = page.locator('#short-toast');
    await expect(short.locator('.toast')).toHaveAttribute('role', 'alert');
    await short.hover();
    await page.waitForTimeout(650);
    await expect(short).toBeVisible();
    await page.mouse.move(20, 20);
    await expect(short).toHaveCount(0, { timeout: 2000 });
    await expect(sticky).toBeVisible();
  });

  test('docs theme toggle persists across reloads', async ({ page }) => {
    await page.goto('/docs/', { waitUntil: 'networkidle' });
    const html = page.locator('html');
    const toggle = page.locator('[data-theme-toggle]');
    const toggleStyle = await toggle.evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, border: style.borderTopWidth };
    });
    expect(toggleStyle.background).toBe('rgba(0, 0, 0, 0)');
    expect(toggleStyle.border).toBe('0px');
    const before = await html.getAttribute('data-theme');
    await toggle.click();
    const after = await html.getAttribute('data-theme');
    expect(after).not.toBe(before);
    await page.reload({ waitUntil: 'networkidle' });
    expect(await html.getAttribute('data-theme')).toBe(after);
    await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('aria-label', /Switch to/);
    await page.evaluate(() => localStorage.removeItem('cropmark-theme'));
  });

  test('framework tabs switch panels and the copy button works', async ({ page }) => {
    await page.goto('/docs/', { waitUntil: 'networkidle' });
    const tabs = page.locator('.framework-demo cm-tabs');
    await tabs.locator('[slot="tab"][data-value="vue"]').click();
    await expect(tabs).toHaveJSProperty('value', 'vue');
    await expect(tabs.locator('[slot="panel"][data-value="vue"]')).toBeVisible();
    await expect(tabs.locator('[slot="panel"][data-value="html"]')).toBeHidden();

    const block = tabs.locator('[slot="panel"][data-value="vue"] [data-codeblock]');
    await block.locator('[data-copy-code]').click();
    await expect(block.locator('.copy-label')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('cm-tabs');
  });
});

test.describe('forms completion and callouts', () => {
  test('select opens a top-layer listbox, supports pointer and keyboard selection', async ({ page }) => {
    await page.goto('/docs/components/select/', { waitUntil: 'networkidle' });
    const select = page.locator('#select-stage-demo');
    const trigger = select.locator('[part="control"]');
    const panel = select.locator('[part="panel"]');

    await expect(trigger).toHaveAttribute('role', 'combobox');
    await expect(trigger).toContainText('Choose a stage');
    await expect(panel).toBeHidden();

    await trigger.click();
    await expect(select).toHaveJSProperty('open', true);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('role', 'listbox');
    expect((await panel.boundingBox())?.height ?? 0).toBeGreaterThan(100);

    await select.locator('[part="option"]', { hasText: 'Harbour' }).click();
    await expect(select).toHaveJSProperty('value', 'harbour');
    await expect(trigger).toContainText('Harbour');
    await expect(panel).toBeHidden();
    await expect(page.locator('[data-select-value]')).toHaveText('Selected: harbour');

    // Arrow navigation from the selected option and Enter to commit.
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(select).toHaveJSProperty('value', 'chapel');

    // Typeahead jumps to the first matching option.
    await page.keyboard.press('g');
    await expect(panel).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(select).toHaveJSProperty('value', 'garden');

    // Escape closes without committing.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(select).toHaveJSProperty('value', 'garden');
  });

  test('select is form-associated, validates, submits and resets', async ({ page }) => {
    await page.goto('/docs/components/select/', { waitUntil: 'networkidle' });
    const form = page.locator('#select-form-demo');
    const select = form.locator('cm-select');
    const status = page.locator('[data-select-form-status]');

    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');

    await select.locator('[part="control"]').click();
    await select.locator('[part="option"]', { hasText: 'Harbour' }).click();
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('stage'))).toBe('harbour');

    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: harbour.');

    await form.evaluate((element: HTMLFormElement) => element.reset());
    await expect(select).toHaveJSProperty('value', '');
  });

  test('radio group selects with pointer and arrow keys, validates, submits and resets', async ({ page }) => {
    await page.goto('/docs/components/radio-group/', { waitUntil: 'networkidle' });
    const group = page.locator('#radio-ticket-demo');
    const radios = group.locator('cm-radio');

    await expect(group).toHaveJSProperty('value', 'standard');
    await expect(radios.nth(0)).toHaveJSProperty('checked', true);
    await expect(radios.nth(1)).toHaveJSProperty('checked', false);

    await radios.nth(1).locator('label').click();
    await expect(group).toHaveJSProperty('value', 'concession');
    await expect(radios.nth(1)).toHaveJSProperty('checked', true);
    await expect(radios.nth(0)).toHaveJSProperty('checked', false);
    await expect(page.locator('[data-radio-value]')).toHaveText('Selected: concession.');

    await radios.nth(1).locator('input').focus();
    await page.keyboard.press('ArrowDown');
    await expect(group).toHaveJSProperty('value', 'vip');
    await expect(radios.nth(2)).toHaveJSProperty('checked', true);
    await expect(radios.nth(2).locator('input')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(group).toHaveJSProperty('value', 'standard');
    await expect(radios.nth(0).locator('input')).toBeFocused();

    // Disabled options are skipped by Home/End navigation.
    const delivery = page.locator('cm-radio-group[label="Delivery"]');
    await delivery.locator('cm-radio').nth(0).locator('input').focus();
    await page.keyboard.press('End');
    await expect(delivery).toHaveJSProperty('value', 'print');
    await expect(delivery.locator('cm-radio').nth(1).locator('input')).toBeFocused();

    const form = page.locator('#radio-form-demo');
    const formGroup = page.locator('#radio-form-group');
    const status = page.locator('[data-radio-form-status]');

    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');

    await formGroup.locator('cm-radio').nth(1).locator('label').click();
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('ticket'))).toBe('concession');
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: concession.');

    await form.evaluate((element: HTMLFormElement) => element.reset());
    await expect(formGroup).toHaveJSProperty('value', '');
  });

  test('textarea updates value, validates, submits and resets', async ({ page }) => {
    await page.goto('/docs/components/textarea/', { waitUntil: 'networkidle' });
    const form = page.locator('#textarea-form-demo');
    const field = form.locator('cm-textarea');
    const status = page.locator('[data-textarea-form-status]');

    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');

    await field.locator('textarea').fill('Low Atlas');
    await expect(field).toHaveJSProperty('value', 'Low Atlas');
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('bio'))).toBe('Low Atlas');
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: Low Atlas.');

    await form.evaluate((element: HTMLFormElement) => element.reset());
    await expect(field).toHaveJSProperty('value', '');
    await expect(field.locator('textarea')).toHaveValue('');

    const errorField = page.locator('.demo-form cm-textarea').nth(1);
    await expect(errorField.locator('[part="error"]')).toBeVisible();
    await expect(errorField.locator('textarea')).toHaveAttribute('aria-invalid', 'true');
  });

  test('callout tones map to roles and dismissible callouts fire an event and remove themselves', async ({ page }) => {
    await page.goto('/docs/components/callout/', { waitUntil: 'networkidle' });
    const callouts = page.locator('.demo-frame cm-callout');
    await expect(callouts).toHaveCount(5);
    await expect(callouts.nth(0).locator('[part="base"]')).toHaveAttribute('role', 'status');
    await expect(callouts.nth(1).locator('[part="base"]')).toHaveAttribute('role', 'alert');
    await expect(callouts.nth(2).locator('[part="base"]')).toHaveClass(/variant-solid/);

    await page.evaluate(() => {
      const target = window as unknown as { __callouts: string[] };
      target.__callouts = [];
      document.querySelector('cm-callout[dismissible]')?.addEventListener('cm-callout-dismiss', () => {
        target.__callouts.push('dismiss');
      });
    });
    await page.locator('#dismissible-callout [part="close"]').click();
    await expect(page.locator('#dismissible-callout')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __callouts: string[] }).__callouts)).toEqual(['dismiss']);
  });
});

test.describe('data, navigation and slider', () => {
  test('table renders semantic rows, custom cells, sorting and empty state', async ({ page }) => {
    await page.goto('/docs/components/table/', { waitUntil: 'networkidle' });
    const table = page.locator('#table-demo');

    await expect(table.locator('caption')).toHaveText('Festival line-up / Day 2');
    await expect(table.locator('thead th')).toHaveText(['Time', 'Artist', 'Stage', 'Status']);
    await expect(table.locator('tbody tr')).toHaveCount(6);
    await expect(table.locator('tbody cm-badge')).toHaveCount(6);
    await expect(table.locator('tbody tr').first().locator('td')).toHaveText(['18:00', 'Mara Vane', 'Main Stage', 'Sold out']);

    const sortStatus = page.locator('[data-table-sort-status]');
    const artistSort = table.locator('[part="sort"]', { hasText: 'Artist' });
    await artistSort.click();
    await expect(table.locator('tbody tr').first().locator('td').nth(1)).toHaveText('Glasshouse Choir');
    await expect(artistSort.locator('xpath=ancestor::th')).toHaveAttribute('aria-sort', 'ascending');
    await expect(sortStatus).toHaveText('Sorted by artist · ascending.');

    await artistSort.click();
    await expect(table.locator('tbody tr').first().locator('td').nth(1)).toHaveText('The Long Rooms');
    await expect(artistSort.locator('xpath=ancestor::th')).toHaveAttribute('aria-sort', 'descending');
    await expect(sortStatus).toHaveText('Sorted by artist · descending.');

    await artistSort.click();
    await expect(table.locator('tbody tr').first().locator('td').nth(1)).toHaveText('Mara Vane');
    await expect(artistSort.locator('xpath=ancestor::th')).not.toHaveAttribute('aria-sort');
    await expect(sortStatus).toHaveText('Sort cleared — original order restored.');

    const emptyTable = page.locator('#table-empty-demo');
    await expect(emptyTable.locator('[part="empty"]')).toHaveText('No late additions yet.');
    await expect(emptyTable.locator('tbody tr')).toHaveCount(1);
  });

  test('pagination changes pages, emits details, clamps values and collapses ranges', async ({ page }) => {
    await page.goto('/docs/components/pagination/', { waitUntil: 'networkidle' });
    const basic = page.locator('#pagination-basic');
    const status = page.locator('[data-pagination-status]');

    await expect(basic).toHaveJSProperty('page', 1);
    await expect(basic).toHaveJSProperty('pages', 5);
    await expect(basic.locator('[part="prev"]')).toBeDisabled();
    await expect(basic.locator('[part="next"]')).toBeEnabled();
    await expect(basic.locator('[part~="button"]')).toHaveCount(5);
    await expect(basic.locator('[part~="current"]')).toHaveText('1');
    await expect(basic.locator('[part~="current"]')).toHaveAttribute('aria-current', 'page');

    await page.evaluate(() => {
      const target = window as unknown as { __pages: Array<{ page: number; previousPage: number }> };
      target.__pages = [];
      document.querySelector('#pagination-basic')?.addEventListener('cm-page-change', (event) => {
        target.__pages.push((event as CustomEvent<{ page: number; previousPage: number }>).detail);
      });
    });

    await basic.locator('[part="button"]', { hasText: '3' }).click();
    await expect(basic).toHaveJSProperty('page', 3);
    await expect(basic.locator('[part~="current"]')).toHaveText('3');
    await expect(status).toHaveText('Page 3 of 5.');
    expect(await page.evaluate(() => (window as unknown as { __pages: Array<{ page: number; previousPage: number }> }).__pages)).toEqual([
      { page: 3, previousPage: 1 },
    ]);

    await basic.locator('[part="next"]').click();
    await expect(basic).toHaveJSProperty('page', 4);
    await basic.locator('[part="prev"]').click();
    await expect(basic).toHaveJSProperty('page', 3);

    // Programmatic values clamp without emitting another event.
    await basic.evaluate((element) => {
      const pagination = element as HTMLElement & { page: number };
      pagination.page = 99;
    });
    await expect(basic).toHaveJSProperty('page', 5);
    await expect(basic.locator('[part="next"]')).toBeDisabled();
    expect(await page.evaluate(() => (window as unknown as { __pages: unknown[] }).__pages.length)).toBe(3);

    const long = page.locator('#pagination-long');
    await expect(long.locator('[part~="button"]')).toHaveCount(5);
    await expect(long.locator('[part="ellipsis"]')).toHaveCount(2);
    await expect(long.locator('[part~="current"]')).toHaveText('10');
    await long.locator('[part~="button"]', { hasText: '20' }).click();
    await expect(long).toHaveJSProperty('page', 20);
    await expect(long.locator('[part~="button"]')).toHaveCount(5);
    await expect(long.locator('[part="ellipsis"]')).toHaveCount(1);
    await expect(long.locator('[part="next"]')).toBeDisabled();
  });

  test('breadcrumbs mark the current item and hide the trailing separator', async ({ page }) => {
    await page.goto('/docs/components/breadcrumbs/', { waitUntil: 'networkidle' });
    const crumbs = page.locator('#breadcrumbs-demo');
    const items = crumbs.locator('cm-breadcrumb');

    await expect(crumbs.locator('nav')).toHaveAttribute('aria-label', 'Breadcrumb');
    await expect(items).toHaveCount(4);
    await expect(items.nth(0).locator('[part="link"]')).toHaveAttribute('href', '#home');
    await expect(items.nth(1).locator('[part="link"]')).toHaveAttribute('href', '#docs');
    await expect(items.nth(2).locator('[part="link"]')).toHaveAttribute('href', '#components');
    await expect(items.nth(3).locator('[part="link"]')).toHaveCount(0);
    await expect(items.nth(3).locator('[part="current"]')).toHaveAttribute('aria-current', 'page');
    await expect(items.nth(3)).toContainText('Breadcrumbs');
    await expect(items.nth(0).locator('[part="separator"]')).toBeVisible();
    await expect(items.nth(3).locator('[part="separator"]')).toBeHidden();
  });

  test('slider updates its value and output, is form-associated and resets', async ({ page }) => {
    await page.goto('/docs/components/slider/', { waitUntil: 'networkidle' });
    const basic = page.locator('#slider-basic');
    const control = basic.locator('input');

    await expect(basic).toHaveJSProperty('value', 68);
    await expect(basic.locator('[part="value"]')).toHaveText('68%');
    await expect(control).toHaveValue('68');

    await control.focus();
    await page.keyboard.press('ArrowRight');
    await expect(basic).toHaveJSProperty('value', 69);
    await expect(basic.locator('[part="value"]')).toHaveText('69%');
    await expect(page.locator('[data-slider-readout]')).toHaveText('Value: 69%');

    const errorSlider = page.locator('.demo-panel cm-slider').nth(1);
    await expect(errorSlider.locator('[part="error"]')).toBeVisible();
    await expect(errorSlider.locator('input')).toHaveAttribute('aria-invalid', 'true');

    const disabledSlider = page.locator('.demo-panel cm-slider').nth(2);
    await expect(disabledSlider.locator('input')).toBeDisabled();

    // Programmatic values clamp to min / max.
    await basic.evaluate((element) => {
      (element as HTMLElement & { value: number }).value = 150;
    });
    await expect(basic).toHaveJSProperty('value', 100);
    await expect(basic.locator('[part="value"]')).toHaveText('100%');

    const form = page.locator('#slider-form-demo');
    const field = page.locator('#slider-form-field');
    const status = page.locator('[data-slider-form-status]');
    await expect(field).toHaveJSProperty('value', 50);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('capacity'))).toBe('50');

    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: 50.');

    await field.locator('input').focus();
    await page.keyboard.press('ArrowRight');
    await expect(field).toHaveJSProperty('value', 51);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('capacity'))).toBe('51');

    await form.locator('cm-button[type="reset"]').click();
    await expect(field).toHaveJSProperty('value', 50);
    await expect(status).toHaveText('Reset: 50.');
  });
});

test.describe('combobox, date picker, popover and drawer', () => {
  test('combobox filters by typing, commits with Enter and reverts on Escape', async ({ page }) => {
    await page.goto('/docs/components/combobox/', { waitUntil: 'networkidle' });
    const combo = page.locator('#combobox-stage-demo');
    const input = combo.locator('[part="control"]');
    const panel = combo.locator('[part="panel"]');

    await expect(input).toHaveAttribute('role', 'combobox');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();

    await input.click();
    await expect(combo).toHaveJSProperty('open', true);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('role', 'listbox');
    await expect(panel.locator('[part="option"]')).toHaveCount(6);

    await input.fill('har');
    await expect(panel.locator('[part="option"]')).toHaveCount(1);
    await expect(panel.locator('[part="option"]')).toContainText('Harbour');
    const activeId = await input.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    await page.keyboard.press('Enter');
    await expect(combo).toHaveJSProperty('value', 'harbour');
    await expect(input).toHaveValue('Harbour');
    await expect(panel).toBeHidden();
    await expect(page.locator('[data-combobox-value]')).toHaveText('Committed: harbour.');

    // Arrow navigation moves from the selected option.
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(combo).toHaveJSProperty('value', 'chapel');

    // Typing filters without changing the committed value; Escape restores the display text.
    await input.fill('gar');
    await expect(panel.locator('[part="option"]')).toHaveCount(1);
    await expect(panel.locator('[part="option"]')).toContainText('Garden');
    await expect(combo).toHaveJSProperty('value', 'chapel');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(input).toHaveValue('Chapel');
    await expect(input).toBeFocused();

    // allow-custom commits typed text as the value.
    const custom = page.locator('.combobox-demo__tone cm-combobox').nth(1);
    await custom.locator('[part="control"]').fill('New Act');
    await expect(custom).toHaveJSProperty('value', 'New Act');
  });

  test('combobox is form-associated, validates, submits and resets', async ({ page }) => {
    await page.goto('/docs/components/combobox/', { waitUntil: 'networkidle' });
    const form = page.locator('#combobox-form-demo');
    const combo = form.locator('cm-combobox');
    const status = page.locator('[data-combobox-form-status]');

    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');

    await combo.locator('[part="control"]').click();
    await combo.locator('[part="option"]', { hasText: 'Harbour' }).click();
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('stage'))).toBe('harbour');

    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: harbour.');

    await form.locator('cm-button[type="reset"]').click();
    await expect(combo).toHaveJSProperty('value', '');
    await expect(combo.locator('[part="control"]')).toHaveValue('');
    await expect(status).toHaveText('Reset: field cleared.');
  });

  test('date picker opens the top-layer calendar, supports keyboard selection and resets', async ({ page }) => {
    await page.goto('/docs/components/date-picker/', { waitUntil: 'networkidle' });
    const picker = page.locator('#date-picker-demo');
    const trigger = picker.locator('[part="control"]');
    const panel = picker.locator('[part="panel"]');

    await expect(trigger).toContainText('18 Dec 2026');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();

    await trigger.click();
    await expect(picker).toHaveJSProperty('open', true);
    await expect(panel).toBeVisible();
    const selectedDay = picker.locator('td[aria-selected="true"] [part="day"]');
    await expect(selectedDay).toHaveText('18');
    await expect(picker.locator('button[data-date="2026-12-18"]')).toBeFocused();
    await expect(picker.locator('button[data-nav="prev"]')).toBeDisabled();

    await picker.locator('button[data-date="2026-12-20"]').click();
    await expect(picker).toHaveJSProperty('value', '2026-12-20');
    await expect(trigger).toContainText('20 Dec 2026');
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-date-value]')).toHaveText('Selected: 2026-12-20.');

    // Keyboard: open, move one day, select with Enter.
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await expect(picker.locator('button[data-date="2026-12-20"]')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(picker.locator('button[data-date="2026-12-21"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(picker).toHaveJSProperty('value', '2026-12-21');
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();

    // Month navigation and standalone calendar selection.
    await trigger.click();
    await picker.locator('button[data-nav="next"]').click();
    await expect(picker.locator('[part="month"]')).toHaveText('January 2027');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();

    const calendar = page.locator('#calendar-demo');
    await calendar.locator('button[data-date="2026-12-24"]').click();
    await expect(calendar).toHaveJSProperty('value', '2026-12-24');
    await expect(page.locator('[data-calendar-value]')).toHaveText('Calendar value: 2026-12-24.');
    await calendar.locator('button[data-date="2026-12-24"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(calendar.locator('button[data-date="2026-12-31"]')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(calendar.locator('button[data-date="2027-01-31"]')).toBeFocused();
    await expect(calendar.locator('[part="month"]')).toHaveText('January 2027');

    const form = page.locator('#date-form-demo');
    const field = page.locator('#date-form-field');
    const status = page.locator('[data-date-form-status]');
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('arrival'))).toBe('2026-12-18');
    await field.evaluate((element) => {
      (element as HTMLElement & { value: string }).value = '';
    });
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await field.locator('[part="control"]').click();
    await field.locator('button[data-date="2026-12-18"]').click();
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: 2026-12-18.');
    await field.locator('[part="control"]').click();
    await field.locator('button[data-date="2026-12-20"]').click();
    await expect(field).toHaveJSProperty('value', '2026-12-20');
    await form.locator('cm-button[type="reset"]').click();
    await expect(field).toHaveJSProperty('value', '2026-12-18');
    await expect(status).toHaveText('Reset: 2026-12-18.');
  });

  test('popover opens with keyboard, focuses content, closes on Escape and outside click', async ({ page }) => {
    await page.goto('/docs/components/popover/', { waitUntil: 'networkidle' });
    const popover = page.locator('#popover-filters-demo');
    const trigger = popover.locator('[part="trigger"]');
    const panel = popover.locator('[part="panel"]');
    const status = page.locator('[data-popover-status]');

    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();

    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(popover).toHaveJSProperty('open', true);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('role', 'dialog');
    await expect(popover.locator('input[type="checkbox"]').first()).toBeFocused();
    await expect(status).toHaveText('Toggle event: open.');

    await page.keyboard.press('Escape');
    await expect(popover).toHaveJSProperty('open', false);
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(status).toHaveText('Toggle event: closed.');

    await trigger.click();
    await expect(panel).toBeVisible();
    await page.mouse.click(4, 500);
    await expect(panel).toBeHidden();
    await expect(popover).toHaveJSProperty('open', false);
  });

  test('drawer opens as a modal, returns focus on Escape and fires open/close events', async ({ page }) => {
    await page.goto('/docs/components/drawer/', { waitUntil: 'networkidle' });
    const drawer = page.locator('#drawer-filters-demo');
    const opener = page.locator('[data-open-drawer="drawer-filters-demo"]');
    const dialog = drawer.locator('dialog');

    await page.evaluate(() => {
      const target = window as unknown as { __drawerEvents: string[] };
      target.__drawerEvents = [];
      const element = document.getElementById('drawer-filters-demo');
      element?.addEventListener('cm-drawer-open', () => target.__drawerEvents.push('open'));
      element?.addEventListener('cm-drawer-close', () => target.__drawerEvents.push('close'));
    });

    await opener.click();
    await expect(drawer).toHaveJSProperty('open', true);
    await expect(dialog).toBeVisible();
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
    await expect(drawer.locator('[part="title"]')).toHaveText('Filter the line-up');

    await page.keyboard.press('Escape');
    await expect(drawer).toHaveJSProperty('open', false);
    await expect(dialog).toBeHidden();
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 500);
    await expect(drawer).toHaveJSProperty('open', false);

    await opener.click();
    await drawer.locator('[part="close"]').click();
    await expect(drawer).toHaveJSProperty('open', false);

    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __drawerEvents: string[] }).__drawerEvents))
      .toEqual(['open', 'close', 'open', 'close', 'open', 'close']);
  });
});

test.describe('avatar, number input, file upload and date range', () => {
  test('avatar derives initials, labels images and hides decorative blocks', async ({ page }) => {
    await page.goto('/docs/components/avatar/', { waitUntil: 'networkidle' });
    const initials = page.locator('#avatar-initials-demo');
    const base = initials.locator('[part="base"]');
    await expect(base).toHaveAttribute('role', 'img');
    await expect(base).toHaveAttribute('aria-label', 'Mara Vane');
    await expect(initials.locator('[part="initials"]')).toHaveText('MV');

    const multiWord = page.locator('.avatar-demo__panel cm-avatar').nth(2);
    await expect(multiWord.locator('[part="initials"]')).toHaveText('OQ');

    const image = page.locator('#avatar-image-demo');
    await expect(image.locator('img')).toBeVisible();
    await expect(image.locator('img')).toHaveAttribute('alt', '');
    await expect(image.locator('[part="base"]')).toHaveAttribute('aria-label', 'Cropmark mark');

    const decorative = page.locator('.avatar-demo__tone cm-avatar[alt=""]');
    await expect(decorative.locator('[part="base"]')).toHaveAttribute('role', 'presentation');
    await expect(decorative.locator('[part="base"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(decorative.locator('[part="base"]')).not.toHaveAttribute('aria-label', /.*/);
  });

  test('number input steps, clamps, validates, submits and resets', async ({ page }) => {
    await page.goto('/docs/components/number-input/', { waitUntil: 'networkidle' });
    const basic = page.locator('#number-basic');
    const input = basic.locator('[part="input"]');
    const decrement = basic.locator('[part="decrement"]');
    const increment = basic.locator('[part="increment"]');

    await expect(basic).toHaveJSProperty('value', 4);
    await expect(input).toHaveValue('4');
    await expect(decrement).toBeEnabled();
    await expect(increment).toBeEnabled();

    await increment.click();
    await expect(basic).toHaveJSProperty('value', 5);
    await expect(input).toHaveValue('5');
    await expect(page.locator('[data-number-value]')).toHaveText('Value: 5.');

    await input.fill('10');
    await expect(basic).toHaveJSProperty('value', 10);
    await expect(increment).toBeDisabled();
    await decrement.click();
    await expect(basic).toHaveJSProperty('value', 9);
    await expect(increment).toBeEnabled();

    await input.fill('');
    await expect(basic).toHaveJSProperty('value', null);
    await expect(input).toHaveValue('');
    await expect(page.locator('[data-number-value]')).toHaveText('Value: empty.');

    // Decimal stepping keeps precision.
    const decimal = page.locator('#number-decimal');
    await expect(decimal).toHaveJSProperty('value', 2.5);
    await decimal.locator('[part="increment"]').click();
    await expect(decimal).toHaveJSProperty('value', 3);
    await decimal.locator('[part="decrement"]').click();
    await expect(decimal).toHaveJSProperty('value', 2.5);

    const errorField = page.locator('.number-demo__tone cm-number-input').nth(1);
    await expect(errorField.locator('[part="error"]')).toBeVisible();
    await expect(errorField.locator('[part="input"]')).toHaveAttribute('aria-invalid', 'true');
    const disabledField = page.locator('.number-demo__tone cm-number-input').nth(2);
    await expect(disabledField.locator('[part="input"]')).toBeDisabled();
    await expect(disabledField.locator('[part="increment"]')).toBeDisabled();

    const form = page.locator('#number-form-demo');
    const field = page.locator('#number-form-field');
    const status = page.locator('[data-number-form-status]');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');

    await field.locator('[part="increment"]').click();
    await expect(field).toHaveJSProperty('value', 1);
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('limit'))).toBe('1');
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: 1.');

    await form.locator('cm-button[type="reset"]').click();
    await expect(field).toHaveJSProperty('value', null);
    await expect(field.locator('[part="input"]')).toHaveValue('');
    await expect(status).toHaveText('Reset: field cleared.');
  });

  test('file upload lists, filters, removes, submits File entries and resets', async ({ page }) => {
    await page.goto('/docs/components/file-upload/', { waitUntil: 'networkidle' });
    const form = page.locator('#file-upload-form-demo');
    const field = page.locator('#file-upload-form-field');
    const input = field.locator('[part="input"]');
    const list = field.locator('[part="list"]');
    const status = page.locator('[data-file-upload-form-status]');

    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');
    await expect(list).toBeHidden();

    await input.setInputFiles([
      { name: 'poster.png', mimeType: 'image/png', buffer: Buffer.from('png-bytes') },
      { name: 'press.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf-bytes') },
    ]);
    await expect(list).toBeVisible();
    await expect(field.locator('[part="item"]')).toHaveCount(2);
    await expect(field.locator('[part="filename"]')).toHaveText(['poster.png', 'press.pdf']);
    expect(await field.evaluate((element) => (element as unknown as { files: File[] }).files.map((file) => file.name))).toEqual([
      'poster.png',
      'press.pdf',
    ]);
    expect(
      await form.evaluate((element: HTMLFormElement) =>
        new FormData(element)
          .getAll('press')
          .map((entry) => (typeof entry === 'string' ? entry : entry.name)),
      ),
    ).toEqual(['poster.png', 'press.pdf']);
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);

    await field.locator('[part="remove"]').first().click();
    await expect(field.locator('[part="item"]')).toHaveCount(1);
    await expect(field.locator('[part="filename"]')).toHaveText('press.pdf');
    await expect(input).toBeFocused();

    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: press.pdf.');

    await form.locator('cm-button[type="reset"]').click();
    await expect(field).toHaveJSProperty('files', []);
    await expect(list).toBeHidden();
    await expect(status).toHaveText('Reset: no files.');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);

    // Single mode replaces instead of appending; accept filters dropped/picked files.
    const single = page.locator('#file-upload-single');
    const singleInput = single.locator('[part="input"]');
    await singleInput.setInputFiles({ name: 'rider.pdf', mimeType: 'application/pdf', buffer: Buffer.from('one') });
    await expect(single.locator('[part="item"]')).toHaveCount(1);
    await singleInput.setInputFiles({ name: 'rider-2.pdf', mimeType: 'application/pdf', buffer: Buffer.from('two') });
    await expect(single.locator('[part="item"]')).toHaveCount(1);
    await expect(single.locator('[part="filename"]')).toHaveText('rider-2.pdf');
    await singleInput.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no') });
    await expect(single.locator('[part="filename"]')).toHaveText('rider-2.pdf');
  });

  test('date range links two calendars, orders dates, submits a pair and resets', async ({ page }) => {
    await page.goto('/docs/components/date-range/', { waitUntil: 'networkidle' });
    const picker = page.locator('#date-range-demo');
    const trigger = picker.locator('[part="control"]');
    const panel = picker.locator('[part="panel"]');
    const startCal = picker.locator('cm-calendar[data-side="start"]');
    const endCal = picker.locator('cm-calendar[data-side="end"]');

    await expect(trigger).toContainText('18 Dec 2026 – 22 Dec 2026');
    await expect(panel).toBeHidden();

    await trigger.click();
    await expect(picker).toHaveJSProperty('open', true);
    await expect(panel).toBeVisible();
    await expect(picker.locator('cm-calendar')).toHaveCount(2);
    await expect(startCal.locator('td[aria-selected="true"] [part="day"]')).toHaveText('18');
    await expect(endCal.locator('td[aria-selected="true"] [part="day"]')).toHaveText('22');
    await expect(startCal.locator('button[data-date="2026-12-18"]')).toBeFocused();

    // Choosing a new start leaves the end in place while the range stays ordered.
    await startCal.locator('button[data-date="2026-12-19"]').click();
    await expect(picker).toHaveJSProperty('start', '2026-12-19');
    await expect(picker).toHaveJSProperty('end', '2026-12-22');
    await expect(panel).toBeVisible();
    await expect(page.locator('[data-date-range-value]')).toHaveText('Selected: 2026-12-19 / 2026-12-22.');

    // A start after the current end clears the end and raises the end calendar minimum.
    await startCal.locator('button[data-date="2026-12-26"]').click();
    await expect(picker).toHaveJSProperty('start', '2026-12-26');
    await expect(picker).toHaveJSProperty('end', '');
    await expect(endCal.locator('button[data-date="2026-12-25"]')).toBeDisabled();
    await expect(endCal.locator('button[data-date="2026-12-27"]')).toBeEnabled();
    await expect(panel).toBeVisible();
    await expect(trigger).toContainText('26 Dec 2026 – Select end');

    await endCal.locator('button[data-date="2026-12-28"]').click();
    await expect(picker).toHaveJSProperty('end', '2026-12-28');
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toContainText('26 Dec 2026 – 28 Dec 2026');
    await expect(page.locator('[data-date-range-value]')).toHaveText('Selected: 2026-12-26 / 2026-12-28.');

    // Keyboard opens onto the selected start day and Escape returns focus.
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await expect(startCal.locator('button[data-date="2026-12-26"]')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(startCal.locator('button[data-date="2026-12-27"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(picker).toHaveJSProperty('start', '2026-12-27');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();

    // Required form validation, paired FormData values and reset.
    const form = page.locator('#date-range-form-demo');
    const field = page.locator('#date-range-form-field');
    const status = page.locator('[data-date-range-form-status]');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submit empty to see required validation.');

    const formTrigger = field.locator('[part="control"]');
    await formTrigger.click();
    const formStart = field.locator('cm-calendar[data-side="start"]');
    const formEnd = field.locator('cm-calendar[data-side="end"]');
    await formStart.locator('button[data-date="2026-12-18"]').click();
    await expect(field).toHaveJSProperty('start', '2026-12-18');
    await expect(field).toHaveJSProperty('end', '');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await formEnd.locator('button[data-nav="prev"]').click();
    await expect(formEnd.locator('[part="month"]')).toHaveText('December 2026');
    await expect(formEnd.locator('button[data-date="2026-12-17"]')).toBeDisabled();
    await formEnd.locator('button[data-date="2026-12-22"]').click();
    await expect(field).toHaveJSProperty('end', '2026-12-22');
    await expect(field.locator('[part="panel"]')).toBeHidden();
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    expect(
      await form.evaluate((element: HTMLFormElement) => {
        const data = new FormData(element);
        return { start: data.get('stay-start'), end: data.get('stay-end') };
      }),
    ).toEqual({ start: '2026-12-18', end: '2026-12-22' });

    await form.locator('cm-button[type="submit"]').click();
    await expect(status).toHaveText('Submitted: 2026-12-18 / 2026-12-22.');
    await form.locator('cm-button[type="reset"]').click();
    await expect(field).toHaveJSProperty('start', '');
    await expect(field).toHaveJSProperty('end', '');
    await expect(status).toHaveText('Reset: no dates.');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);

    // The explicit error specimen still shows its error and disabled specimen is disabled.
    await expect(page.locator('.date-range-demo__tone cm-date-range').first().locator('[part="error"]')).toBeVisible();
    await expect(page.locator('.date-range-demo__tone cm-date-range').nth(1).locator('[part="control"]')).toBeDisabled();
  });
});

test.describe('divider, kbd, skeleton and split button', () => {
  test('divider exposes orientation and label semantics', async ({ page }) => {
    await page.goto('/docs/components/divider/', { waitUntil: 'networkidle' });
    const plain = page.locator('#divider-plain');
    await expect(plain.locator('[part="base"]')).toHaveAttribute('role', 'separator');
    await expect(plain.locator('[part="base"]')).toHaveAttribute('aria-orientation', 'horizontal');
    await expect(plain.locator('[part="line"]')).toHaveCount(1);
    await expect(plain.locator('[part="label"]')).toHaveCount(0);

    const labelled = page.locator('#divider-labelled');
    await expect(labelled.locator('[part="base"]')).toHaveAttribute('aria-label', 'Or continue');
    await expect(labelled.locator('[part="label"]')).toHaveText('Or continue');
    await expect(labelled.locator('[part="line"]')).toHaveCount(2);

    const vertical = page.locator('#divider-vertical');
    await expect(vertical.locator('[part="base"]')).toHaveAttribute('aria-orientation', 'vertical');
    await expect(vertical.locator('[part="line"]')).toHaveCount(1);
    const verticalLabelled = page.locator('cm-divider[orientation="vertical"][label]');
    await expect(verticalLabelled.locator('[part="label"]')).toHaveText('More');
    await expect(verticalLabelled.locator('[part="line"]')).toHaveCount(2);
  });

  test('kbd renders key hints in quiet and outline variants', async ({ page }) => {
    await page.goto('/docs/components/kbd/', { waitUntil: 'networkidle' });
    const quiet = page.locator('#kbd-quiet');
    await expect(quiet).toHaveText('Ctrl');
    await expect(quiet.locator('kbd')).toHaveClass(/variant-quiet/);
    const outline = page.locator('#kbd-outline');
    await expect(outline).toHaveText('Esc');
    await expect(outline.locator('kbd')).toHaveClass(/variant-outline/);
    await expect(outline.locator('kbd')).toHaveCSS('border-top-width', '2px');
    await expect(outline.locator('kbd')).toHaveCSS('border-top-style', 'solid');
  });

  test('segmented switches with pointer and keyboard, toggles multiple values, submits and resets', async ({ page }) => {
    await page.goto('/docs/components/segmented/', { waitUntil: 'networkidle' });
    const single = page.locator('#segmented-view');
    await expect(single).toHaveJSProperty('value', 'lineup');
    await expect(single.locator('[data-value="lineup"]')).toHaveAttribute('role', 'radio');
    await expect(single.locator('[data-value="lineup"]')).toHaveAttribute('aria-checked', 'true');
    await expect(single.locator('[data-value="map"]')).toBeDisabled();

    await single.locator('[data-value="stages"]').click();
    await expect(single).toHaveJSProperty('value', 'stages');
    await expect(single.locator('[data-value="stages"]')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('[data-segmented-single]')).toHaveText('stages');

    await single.locator('[data-value="stages"]').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(single).toHaveJSProperty('value', 'lineup');
    await expect(single.locator('[data-value="lineup"]')).toBeFocused();
    await expect(single.locator('[data-value="lineup"]')).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('End');
    await expect(single).toHaveJSProperty('value', 'stages');

    const multiple = page.locator('#segmented-stages');
    await expect(multiple).toHaveJSProperty('value', 'main,harbour');
    await multiple.locator('[data-value="garden"]').click();
    await expect(multiple).toHaveJSProperty('value', 'main,harbour,garden');
    await expect(multiple.locator('[data-value="garden"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-segmented-multiple]')).toHaveText('main,harbour,garden');
    await multiple.locator('[data-value="main"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(multiple.locator('[data-value="harbour"]')).toBeFocused();
    await expect(multiple).toHaveJSProperty('value', 'main,harbour,garden');

    const form = page.locator('#segmented-form-demo');
    const formControl = page.locator('#segmented-form');
    await formControl.locator('[data-value="roomy"]').click();
    await form.locator('cm-button[type="submit"]').click();
    await expect(form.locator('[data-segmented-form-status]')).toHaveText('Submitted: roomy.');
    await form.locator('cm-button[type="reset"]').click();
    await expect(formControl).toHaveJSProperty('value', 'standard');
    await expect(form.locator('[data-segmented-form-status]')).toHaveText('Reset to the initial selection.');
    await expect(formControl.locator('[data-value="standard"]')).toHaveAttribute('aria-checked', 'true');
  });

  test('chip removes itself, honors canceled events, disables removal and exposes labels', async ({ page }) => {
    await page.goto('/docs/components/chip/', { waitUntil: 'networkidle' });
    const filters = page.locator('#chip-filters');
    const chips = filters.locator('cm-chip');
    await expect(chips).toHaveCount(3);
    await expect(chips.first().locator('[part="remove"]')).toHaveAttribute('aria-label', 'Remove Saturday');
    await expect(chips.nth(2).locator('[part="remove"]')).toBeDisabled();

    await chips.first().locator('[part="remove"]').click();
    await expect(chips).toHaveCount(2);
    await expect(page.locator('[data-chip-output]')).toHaveText('Removed: Saturday.');

    await filters.locator('cm-chip').first().evaluate((chip) => {
      chip.addEventListener('cm-chip-remove', (event) => event.preventDefault(), { once: true });
    });
    await filters.locator('cm-chip').first().locator('[part="remove"]').click();
    await expect(filters.locator('cm-chip')).toHaveCount(2);
    await expect(page.locator('[data-chip-output]')).toHaveText('Removed: On sale.');
    await filters.locator('cm-chip').first().locator('[part="remove"]').click();
    await expect(filters.locator('cm-chip')).toHaveCount(1);
    await expect(filters.locator('cm-chip').first()).toHaveAttribute('disabled', '');

    const staticChip = page.locator('.chip-demo cm-chip:not([removable])').first();
    await expect(staticChip.locator('[part="remove"]')).toHaveCount(0);
    const customLabel = page.locator('cm-chip[remove-label="Remove Main Stage"]');
    await expect(customLabel.locator('[part="remove"]')).toHaveAttribute('aria-label', 'Remove Main Stage');
  });

  test('spinner hides unlabelled blocks, labels status blocks and keeps four square cells', async ({ page }) => {
    await page.goto('/docs/components/spinner/', { waitUntil: 'networkidle' });
    const unlabelled = page.locator('.demo-frame cm-spinner').first();
    await expect(unlabelled).toHaveAttribute('size', 'sm');
    await expect(unlabelled.locator('[part="base"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(unlabelled.locator('[part="cell"]')).toHaveCount(4);

    const labelled = page.locator('cm-spinner[label="Caching programme"]');
    await expect(labelled.locator('[part="base"]')).toHaveAttribute('role', 'status');
    await expect(labelled.locator('[part="base"]')).toHaveAttribute('aria-label', 'Caching programme');
    await expect(labelled.locator('[part="base"]')).toHaveAttribute('aria-busy', 'true');
    await expect(labelled.locator('[part="cell"]')).toHaveCount(4);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const animation = await labelled.locator('[part="cell"]').first().evaluate((cell) => getComputedStyle(cell).animationName);
    expect(animation).toBe('none');
  });

  test('empty state renders its icon, heading, body and action slot', async ({ page }) => {
    await page.goto('/docs/components/empty/', { waitUntil: 'networkidle' });
    const quiet = page.locator('#empty-quiet');
    await expect(quiet.locator('[part="heading"]')).toHaveText('No shows match that stage');
    await expect(quiet.locator('[part="icon"] svg')).toHaveCount(1);
    await expect(quiet.locator('[part="action"]')).toBeVisible();
    await quiet.locator('#empty-clear').click();
    await expect(page.locator('[data-empty-output]')).toHaveText('Action: clear filter clicked.');

    const ink = page.locator('#empty-ink');
    await expect(ink.locator('[part="icon"] svg')).toHaveCount(1);
    await expect(ink.locator('[part="action"]')).toBeHidden();

    const copyOnly = page.locator('.empty-demo cm-empty[variant="solid"]').first();
    await expect(copyOnly.locator('[part="heading"]')).toHaveCount(0);
    await expect(copyOnly.locator('[part="action"]')).toBeHidden();
    await expect(page.locator('cm-empty svg[slot="icon"]')).toHaveCount(1);
  });

  test('skeleton renders bars, hides decorative blocks and labels status blocks', async ({ page }) => {
    await page.goto('/docs/components/skeleton/', { waitUntil: 'networkidle' });
    const single = page.locator('#skeleton-single');
    const singleBase = single.locator('[part="base"]');
    await expect(singleBase).toHaveAttribute('role', 'presentation');
    await expect(singleBase).toHaveAttribute('aria-hidden', 'true');
    await expect(single.locator('[part="bar"]')).toHaveCount(1);
    expect(await singleBase.evaluate((element) => (element as HTMLElement).style.inlineSize)).toBe('60%');
    expect(await single.locator('[part="bar"]').evaluate((element) => (element as HTMLElement).style.blockSize)).toBe(
      '1.1rem',
    );

    const labelled = page.locator('#skeleton-labelled');
    const labelledBase = labelled.locator('[part="base"]');
    await expect(labelledBase).toHaveAttribute('role', 'status');
    await expect(labelledBase).toHaveAttribute('aria-label', 'Loading line-up');
    await expect(labelledBase).toHaveAttribute('aria-busy', 'true');
    await expect(labelledBase).not.toHaveAttribute('aria-hidden', 'true');
    const bars = labelled.locator('[part="bar"]');
    await expect(bars).toHaveCount(2);
    expect(await bars.nth(0).evaluate((element) => (element as HTMLElement).style.inlineSize)).toBe('100%');
    expect(await bars.nth(1).evaluate((element) => (element as HTMLElement).style.inlineSize)).toBe('60%');
  });

  test('split button fires primary and menu actions, navigates by keyboard and disables both parts', async ({ page }) => {
    await page.goto('/docs/components/split-button/', { waitUntil: 'networkidle' });
    const split = page.locator('#split-demo');
    const primary = split.locator('[part="primary"]');
    const toggle = split.locator('[part="toggle"]');
    const panel = split.locator('[part="panel"]');
    const output = page.locator('[data-split-output]');

    const csv = split.locator('button[data-value="CSV line-up"]');
    const json = split.locator('button[data-value="JSON timetable"]');
    const pdf = split.locator('button[data-value="Pocket guide PDF"]');

    await expect(primary).toHaveText('Export programme');
    await expect(toggle).toHaveAttribute('aria-haspopup', 'menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();
    await expect(csv).toHaveAttribute('role', 'menuitem');

    await primary.click();
    await expect(output).toHaveText('Action: primary / export.');
    await expect(panel).toBeHidden();

    await toggle.click();
    await expect(split).toHaveJSProperty('open', true);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('role', 'menu');
    await expect(csv).toBeFocused();
    await json.click();
    await expect(output).toHaveText('Action: menu / JSON timetable.');
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await expect(csv).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(json).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(pdf).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(output).toHaveText('Action: menu / Pocket guide PDF.');
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();

    await page.keyboard.press('ArrowUp');
    await expect(panel).toBeVisible();
    await expect(pdf).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();

    // Primary Arrow Down opens the menu too.
    await primary.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await expect(csv).toBeFocused();
    await page.keyboard.press('Escape');

    const disabled = page.locator('.split-demo__tone cm-split-button[disabled]');
    await expect(disabled.locator('[part="primary"]')).toBeDisabled();
    await expect(disabled.locator('[part="toggle"]')).toBeDisabled();
  });
});

test.describe('sparkline, bar chart, heatmap and stacked bar', () => {
  test('sparkline draws a line or bars from reactive values with an accessible label', async ({ page }) => {
    await page.goto('/docs/components/sparkline/', { waitUntil: 'networkidle' });
    const line = page.locator('#sparkline-line-demo');
    const lineSvg = line.locator('[part="base"]');
    await expect(lineSvg).toHaveAttribute('role', 'img');
    await expect(lineSvg).toHaveAttribute('aria-label', 'Ticket sales trend');
    await expect(line.locator('polyline')).toHaveCount(1);
    const points = await line.locator('polyline').getAttribute('points');
    expect(points?.trim().split(/\s+/)).toHaveLength(8);
    await expect(line.locator('[part="frame"]')).toHaveCSS('height', '40px');

    const bars = page.locator('#sparkline-bars-demo');
    await expect(bars.locator('rect')).toHaveCount(6);
    await expect(bars.locator('svg')).toHaveAttribute('role', 'img');
    await expect(bars.locator('svg')).toHaveAttribute('aria-label', 'Daily shows');

    const inkBars = page.locator('#sparkline-bars-ink-demo');
    await expect(inkBars.locator('rect')).toHaveCount(6);
    const negativeY = await inkBars
      .locator('rect')
      .nth(1)
      .evaluate((element) => Number(element.getAttribute('y')));
    const positiveY = await inkBars
      .locator('rect')
      .nth(0)
      .evaluate((element) => Number(element.getAttribute('y')));
    expect(negativeY).toBeGreaterThan(positiveY);
  });

  test('bar chart renders vertical and horizontal bars, values, tones and hidden data', async ({ page }) => {
    await page.goto('/docs/components/bar-chart/', { waitUntil: 'networkidle' });
    const vertical = page.locator('#bar-chart-vertical-demo');
    await expect(vertical.locator('[part="base"]')).toHaveAttribute('role', 'group');
    await expect(vertical.locator('[part="base"]')).toHaveAttribute('aria-label', 'Shows by stage');
    await expect(vertical.locator('[part="bar"]')).toHaveCount(6);
    await expect(vertical.locator('[part="label"]')).toHaveText([
      'Main Stage',
      'Harbour',
      'Chapel',
      'Warehouse',
      'Garden',
      'Late Room',
    ]);
    await expect(vertical.locator('[part="value"]')).toHaveText(['18', '12', '9', '8', '7', '4']);
    await expect(vertical.locator('[part="data"] li')).toHaveCount(6);
    await expect(vertical.locator('[part="data"] li').first()).toHaveText('Main Stage: 18');
    expect(await vertical.locator('[part="bar"]').first().evaluate((element) => (element as HTMLElement).style.height)).toBe(
      '100%',
    );

    const horizontal = page.locator('#bar-chart-horizontal-demo');
    await expect(horizontal).toHaveAttribute('orientation', 'horizontal');
    await expect(horizontal.locator('[part="bar"]')).toHaveCount(4);
    await expect(horizontal.locator('[part="value"]')).toHaveText(['96%', '88%', '100%', '91%']);
    await expect(horizontal.locator('[part="data"] li').first()).toHaveText('Main Stage: 96%');
    expect(
      await horizontal.locator('[part="bar"]').first().evaluate((element) => (element as HTMLElement).style.inlineSize),
    ).toBe('96%');
    expect(await horizontal.locator('[part="bar"]').first().getAttribute('style')).toContain('var(--cm-sun)');
    const layers = await horizontal.evaluate((element) => {
      const tracks = element.shadowRoot!.querySelector<HTMLElement>('.h-tracks')!;
      const bar = tracks.querySelector<HTMLElement>('.bar')!;
      const value = tracks.querySelector<HTMLElement>('.value')!;
      return {
        rule: Number(getComputedStyle(tracks, '::before').zIndex),
        bar: Number(getComputedStyle(bar).zIndex),
        value: Number(getComputedStyle(value).zIndex),
      };
    });
    expect(layers.rule).toBeGreaterThan(layers.bar);
    expect(layers.value).toBeGreaterThan(layers.rule);
  });

  test('heatmap quantises cells into levels and mirrors values in a hidden table', async ({ page }) => {
    await page.goto('/docs/components/heatmap/', { waitUntil: 'networkidle' });
    const paper = page.locator('#heatmap-paper-demo');
    await expect(paper.locator('[part="base"]')).toHaveAttribute('role', 'group');
    await expect(paper.locator('[part="base"]')).toHaveAttribute('aria-label', 'Late Room activity by hour');
    const cells = paper.locator('[part="cell"]');
    await expect(cells).toHaveCount(28);
    await expect(cells.nth(0)).toHaveAttribute('data-level', '0');
    await expect(cells.nth(1)).toHaveAttribute('data-level', '2');
    await expect(cells.nth(5)).toHaveAttribute('data-level', '4');
    await expect(paper.locator('[part="grid"]')).toHaveAttribute('aria-hidden', 'true');
    const table = paper.locator('table');
    await expect(table.locator('caption')).toHaveText('Late Room activity by hour');
    await expect(table.locator('tbody tr')).toHaveCount(4);
    await expect(table.locator('tbody tr').first().locator('th')).toHaveText('Row 1');
    await expect(table.locator('tbody tr').first().locator('td')).toHaveText([
      '0',
      '2',
      '4',
      '1',
      '3',
      '5',
      '0',
    ]);

    const ink = page.locator('#heatmap-ink-demo');
    await expect(ink.locator('[part="cell"]')).toHaveCount(16);
    await expect(ink.locator('[part="cell"][data-level="3"]').first()).toBeVisible();
    await expect(ink.locator('table caption')).toHaveText('Stage density by day');
    await expect(ink.locator('tbody tr')).toHaveCount(4);
  });

  test('stacked bar sizes segments, builds a legend and exposes hidden data', async ({ page }) => {
    await page.goto('/docs/components/stacked-bar/', { waitUntil: 'networkidle' });
    const demo = page.locator('#stacked-bar-demo');
    await expect(demo.locator('[part="base"]')).toHaveAttribute('role', 'group');
    await expect(demo.locator('[part="base"]')).toHaveAttribute('aria-label', 'Ticket mix by stage');
    const segments = demo.locator('[part="segment"]');
    await expect(segments).toHaveCount(3);
    const widths = await segments.evaluateAll((elements) =>
      elements.map((element) => (element as HTMLElement).style.inlineSize),
    );
    expect(widths).toEqual(['50%', '30%', '20%']);
    expect(await segments.nth(0).getAttribute('style')).toContain('var(--cm-cobalt)');
    expect(await segments.nth(1).getAttribute('style')).toContain('var(--cm-grass)');
    await expect(demo.locator('[part="bar"]')).toHaveAttribute('aria-hidden', 'true');
    await expect(demo.locator('[part="legend"]')).toBeVisible();
    await expect(demo.locator('[part="legend"] .legend-label')).toHaveText(['Main Stage', 'Harbour', 'Chapel']);
    await expect(demo.locator('[part="legend"] .legend-value')).toHaveText(['50', '30', '20']);
    await expect(demo.locator('[part="data"] li')).toHaveText([
      'Main Stage: 50',
      'Harbour: 30',
      'Chapel: 20',
    ]);

    const ink = page.locator('#stacked-bar-ink-demo');
    const inkSegments = ink.locator('[part="segment"]');
    await expect(inkSegments).toHaveCount(2);
    expect(
      await inkSegments.evaluateAll((elements) =>
        elements.map((element) => (element as HTMLElement).style.inlineSize),
      ),
    ).toEqual(['42%', '28%']);
    await expect(ink.locator('[part="legend"] .legend-value')).toHaveText(['42%', '28%']);
    await expect(ink.locator('[part="data"] li')).toHaveText(['Indoor: 42%', 'Outdoor: 28%']);

    await ink.evaluate((element) => {
      (element as HTMLElement & { hideLegend: boolean }).hideLegend = true;
    });
    await expect(ink.locator('[part="legend"]')).toBeHidden();
    await expect(ink.locator('[part="data"] li')).toHaveText(['Indoor: 42%', 'Outdoor: 28%']);
  });
});

test.describe('playground', () => {
  test('retunes a live preview and exports tokens', async ({ page }) => {
    await page.goto('/playground/', { waitUntil: 'networkidle' });
    const preview = page.locator('#preview');
    const output = page.locator('#pg-output');

    await expect(preview).toHaveAttribute('data-theme', 'light');
    await expect(output).toContainText('--cm-action: #1d4ed8;');
    await expect(output).toContainText('--cm-edge: 0px;');
    await expect(output).toContainText('--cm-gradient: none;');
    await expect(page.locator('[data-pv-meta]')).toHaveText('PAPER / COBALT / 4PX');
    await expect(page.locator('#pg-cropmarks')).toHaveAttribute('disabled', '');
    // Paper is actually paper, even though the playground sits in an ink section.
    await expect(page.locator('#preview .preview__mast')).toHaveCSS('background-color', 'rgb(244, 241, 231)');
    await expect(page.locator('#preview .pv-panel').first()).toHaveCSS('background-color', 'rgb(244, 241, 231)');

    await page.locator('.accent-opt[data-accent="grass"]').click();
    await page.locator('.choice[data-base="dark"]').click();
    await page.locator('.choice[data-density="roomy"]').click();
    await page.locator('.choice[data-edges="outline"]').click();
    await page.locator('.choice[data-cropmarks="on"]').click();

    await expect(preview).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('[data-pv-meta]')).toHaveText('INK / GRASS / 8PX');
    await expect(page.locator('#preview .preview__mast')).toHaveCSS('background-color', 'rgb(11, 15, 14)');
    await expect(page.locator('.accent-opt[data-accent="grass"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.choice[data-base="dark"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.choice[data-edges="outline"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.choice[data-cropmarks="on"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#pg-cropmarks')).not.toHaveAttribute('disabled', '');
    await expect(output).toContainText('--cm-action: #2cb96b;');
    await expect(output).toContainText('--cm-action-fg: #06110c;');
    await expect(output).toContainText('--cm-edge: 2px;');
    await expect(output).toContainText('--cm-gutter: 8px;');
    await expect(output).toContainText('--cm-tile-pad: 1.75rem;');
    await expect(output).toContainText('data-theme="dark"');
    await expect(output).toContainText('<cm-cropmarks>');
    await expect(preview).toHaveCSS('background-color', 'rgb(27, 35, 33)');

    const computed = await preview.evaluate((element) => {
      const style = getComputedStyle(element);
      const tile = element.querySelector('cm-tile');
      return {
        action: style.getPropertyValue('--cm-action').trim(),
        edge: style.getPropertyValue('--cm-edge').trim(),
        gutter: style.getPropertyValue('--cm-gutter').trim(),
        bg: style.backgroundColor,
        tileEdge: tile ? getComputedStyle(tile).borderTopWidth : null,
      };
    });
    expect(computed).toEqual({
      action: '#2cb96b',
      edge: '2px',
      gutter: '8px',
      bg: 'rgb(27, 35, 33)',
      tileEdge: '2px',
    });

    // The dialog lives inside the preview, so it follows the chosen tokens.
    await page.locator('[data-open-dialog="pg-dialog"]').click();
    const dialog = page.locator('#pg-dialog');
    await expect(dialog).toHaveJSProperty('open', true);
    const dialogColors = await dialog.locator('dialog').evaluate((element) => {
      const style = getComputedStyle(element);
      return { bg: style.backgroundColor, color: style.color };
    });
    expect(dialogColors).toEqual({ bg: 'rgb(11, 15, 14)', color: 'rgb(244, 241, 231)' });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveJSProperty('open', false);

    await page.locator('.token-copy').click();
    await expect(page.locator('.token-copy .copy-label')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('--cm-action: #2cb96b;');

    await page.locator('#pg-reset').click();
    await expect(preview).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('[data-pv-meta]')).toHaveText('PAPER / COBALT / 4PX');
    await expect(output).toContainText('--cm-action: #1d4ed8;');
    await expect(output).toContainText('--cm-edge: 0px;');
    await expect(page.locator('#pg-cropmarks')).toHaveAttribute('disabled', '');
    await expect(page.locator('.choice[data-edges="none"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.choice[data-cropmarks="none"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('custom accent colours and gradients flow into the preview and output', async ({ page }) => {
    await page.goto('/playground/', { waitUntil: 'networkidle' });
    const preview = page.locator('#preview');
    const output = page.locator('#pg-output');

    // Custom accent: choose the swatch, then pick a colour.
    await page.locator('.accent-opt[data-accent="custom"]').click();
    await expect(page.locator('.accent-opt[data-accent="custom"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(output).toContainText('--cm-action: #c2185b;');
    await expect(output).toContainText('--cm-action-fg: #ffffff;');
    await expect(output).toContainText('--cm-action-hover: #a3144c;');

    await page.locator('#pg-accent-color').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '#ffc83d';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(output).toContainText('--cm-action: #ffc83d;');
    await expect(output).toContainText('--cm-action-fg: #0b0f0e;');
    expect(
      await preview.evaluate((element) => getComputedStyle(element).getPropertyValue('--cm-action').trim()),
    ).toBe('#ffc83d');

    // Dusk gradient adapts to the base theme.
    await page.locator('.choice[data-gradient="dusk"]').click();
    await expect(page.locator('.choice[data-gradient="dusk"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(output).toContainText('--cm-gradient: linear-gradient(135deg, #ffc83d 0%, #ff7a5c 100%);');
    await expect(page.locator('[data-gradient-preview]')).toHaveAttribute('data-active', '');
    await expect(preview).toHaveAttribute('data-gradient-gutters', '');
    const lightMastImage = await page.locator('#preview .preview__mast').evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(lightMastImage).toContain('linear-gradient');

    await page.locator('.choice[data-base="dark"]').click();
    await expect(output).toContainText('--cm-gradient: linear-gradient(135deg, #1d4ed8 0%, #9c3f86 100%);');
    await expect(preview).not.toHaveAttribute('data-gradient-gutters', '');

    // Custom gradient colours switch the mode to Custom automatically.
    await page.locator('#pg-grad-from').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '#123456';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#pg-grad-to').evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '#abcdef';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('.choice[data-gradient="custom"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(output).toContainText('--cm-gradient: linear-gradient(135deg, #123456 0%, #abcdef 100%);');

    await page.locator('#pg-reset').click();
    await expect(output).toContainText('--cm-action: #1d4ed8;');
    await expect(output).toContainText('--cm-gradient: none;');
    await expect(page.locator('.choice[data-gradient="none"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.accent-opt[data-accent="cobalt"]')).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('edges, outlines and crop marks', () => {
  test('outlines are off by default and can be switched on per token', async ({ page }) => {
    await page.goto('/docs/components/toast/', { waitUntil: 'networkidle' });
    await page.locator('.toast-demo cm-button', { hasText: 'Ink toast' }).click();
    const toast = toastWithHeading(page, 'Schedule updated');
    await expect(toast.locator('.toast')).toHaveCSS('border-top-width', '0px');
    await toast.evaluate((element) => (element as HTMLElement).style.setProperty('--cm-edge', '2px'));
    await expect(toast.locator('.toast')).toHaveCSS('border-top-width', '2px');
    await toast.locator('[part="close"]').click();

    await page.goto('/docs/components/dialog/', { waitUntil: 'networkidle' });
    const panel = page.locator('#docs-dialog-demo [part="panel"]');
    await expect(panel).toHaveCSS('border-top-width', '6px');
    await page.locator('#docs-dialog-demo').evaluate((element) => (element as HTMLElement).style.setProperty('--cm-dialog-edge', '0px'));
    await expect(panel).toHaveCSS('border-top-width', '0px');
  });

  test('crop marks are opt-in: one deliberate specimen on the home grid, docs helper elsewhere', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    // One crop-marked tile is shown on purpose in the live-parts grid; nothing else is framed.
    await expect(page.locator('cm-cropmarks')).toHaveCount(1);
    await expect(page.locator('.parts cm-cropmarks')).toHaveCount(1);
    await expect(page.locator('.hero__install cm-tile')).toHaveCSS('border-top-width', '0px');

    await page.goto('/docs/components/button/', { waitUntil: 'networkidle' });
    await expect(page.locator('cm-cropmarks')).toHaveCount(0);

    await page.goto('/docs/', { waitUntil: 'networkidle' });
    const cropmarks = page.locator('cm-cropmarks').first();
    await expect(cropmarks.locator('.mark--tl')).toBeVisible();
    // Marks sit inside the wrapped block so gutters stay unchanged.
    const inside = await cropmarks.evaluate((wrapper) => {
      const mark = wrapper.shadowRoot!.querySelector('.mark--tl')!.getBoundingClientRect();
      const target = wrapper.querySelector('cm-tile')!.getBoundingClientRect();
      return mark.left >= target.left && mark.top >= target.top && mark.right <= target.right && mark.bottom <= target.bottom;
    });
    expect(inside).toBe(true);
    // Contrast stays valid on dark docs too: ink marks on the sun tile.
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    const markColor = await cropmarks.locator('.mark--tl').evaluate((element) => getComputedStyle(element).borderTopColor);
    expect(markColor).toBe('rgb(11, 15, 14)');
    await cropmarks.evaluate((element) => {
      (element as HTMLElement & { disabled: boolean }).disabled = true;
    });
    await expect(cropmarks.locator('.mark--tl')).toBeHidden();
    await page.evaluate(() => {
      delete document.documentElement.dataset.theme;
    });
  });

  test('gradients are native on surfaces and text, and never leak into child components', async ({ page }) => {
    await page.goto('/docs/', { waitUntil: 'networkidle' });

    // Gradient-filled tile.
    const gradientTile = page.locator('.custom-demo cm-tile').nth(1);
    const tileStyle = await gradientTile.evaluate((element) => {
      const style = getComputedStyle(element);
      return { image: style.backgroundImage, color: style.backgroundColor };
    });
    expect(tileStyle.image).toContain('linear-gradient');
    expect(tileStyle.color).toBe('rgb(11, 15, 14)');

    // The solid button inside it resets the inherited gradient and stays flat and legible.
    const childButton = await gradientTile.locator('cm-button').evaluate((element) => {
      const button = element.shadowRoot!.querySelector<HTMLElement>('.btn')!;
      const style = getComputedStyle(button);
      return { image: style.backgroundImage, color: style.backgroundColor, text: style.color };
    });
    expect(childButton.image).toBe('none');
    expect(childButton.color).toBe('rgb(244, 241, 231)');
    expect(childButton.text).toBe('rgb(11, 15, 14)');

    // Gradient text: clipped to the stat value, and available to arbitrary text via the utility class.
    const statValue = page.locator('.custom-demo cm-stat[gradient] [part="value"]');
    const statStyle = await statValue.evaluate((element) => {
      const style = getComputedStyle(element);
      return { image: style.backgroundImage, fill: style.webkitTextFillColor };
    });
    expect(statStyle.image).toContain('linear-gradient');
    expect(statStyle.fill).toBe('rgba(0, 0, 0, 0)');

    await page.goto('/showcase/festival/', { waitUntil: 'networkidle' });
    // The festival showcase stays flat by design.
    const heroImage = await page.locator('.fest-hero').evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(heroImage).toBe('none');
    const snapImage = await page.locator('.fest-snap .snap-tile').last().evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(snapImage).toBe('none');

    await page.goto('/', { waitUntil: 'networkidle' });
    // Home: rules and the live-parts grid stay flat; the hero dot carries the only gradient there, and the
    // crop-marked tile remains a single opt-in specimen.
    const rulesImage = await page.locator('.rule-tile--5').evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(rulesImage).toBe('none');
    const partsGradient = await page.locator('.parts .part--dialog').evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(partsGradient).toBe('none');
    const heroDot = await page.locator('.hero__dot').evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(heroDot).toContain('linear-gradient');
    await expect(page.locator('.parts cm-cropmarks')).toHaveCount(1);
    const marksInside = await page.locator('.parts cm-cropmarks').evaluate((wrapper) => {
      const mark = wrapper.shadowRoot!.querySelector('.mark--tl')!.getBoundingClientRect();
      const target = wrapper.querySelector('cm-tile')!.getBoundingClientRect();
      return mark.left >= target.left && mark.top >= target.top && mark.right <= target.right && mark.bottom <= target.bottom;
    });
    expect(marksInside).toBe(true);
  });

  test('progress is a single track and fill, with no segments', async ({ page }) => {
    await page.goto('/docs/components/progress/', { waitUntil: 'networkidle' });
    const tracks = page.locator('.demo-frame [role="progressbar"]');
    await expect(tracks).toHaveCount(5);
    const info = await tracks.first().evaluate((track) => {
      const fill = track.querySelector<HTMLElement>('.fill');
      return {
        fills: track.querySelectorAll('.fill').length,
        segments: track.querySelectorAll('.seg').length,
        ratio: fill ? fill.getBoundingClientRect().width / track.getBoundingClientRect().width : 0,
      };
    });
    expect(info.fills).toBe(1);
    expect(info.segments).toBe(0);
    expect(info.ratio).toBeGreaterThan(0.66);
    expect(info.ratio).toBeLessThan(0.7);
  });
});

test.describe('festival showcase', () => {
  test('line-up filters, stages, export menu and late additions all work', async ({ page }) => {
    await page.goto('/showcase/festival/', { waitUntil: 'networkidle' });
    const rows = page.locator('#lineup-table tbody tr');
    await expect(rows).toHaveCount(12);

    // Hero info popover opens and Escape returns focus to the trigger.
    const info = page.locator('.fest-hero cm-popover');
    await info.locator('[part="trigger"]').click();
    await expect(info.locator('[part="panel"]')).toBeVisible();
    await expect(info.locator('.fest-info__copy')).toContainText('Harbour District');
    await page.keyboard.press('Escape');
    await expect(info.locator('[part="panel"]')).toBeHidden();
    await expect(info.locator('[part="trigger"]')).toBeFocused();

    // Snapshot analytics use the chart and avatar parts.
    await expect(page.locator('#fest-stage-chart [part="bar"]')).toHaveCount(6);
    await expect(page.locator('#fest-stage-chart [part="data"] li')).toHaveCount(6);
    await expect(page.locator('#fest-ticket-mix [part="segment"]')).toHaveCount(4);
    await expect(page.locator('#fest-sales-spark [part="line"]')).toHaveCount(1);
    await expect(page.locator('#fest-activity-heatmap [part="cell"]')).toHaveCount(42);
    await expect(page.locator('.fest-snap__analytics .fest-late-item')).toHaveCount(3);
    await expect(page.locator('.fest-late-item cm-avatar').first().locator('[part="initials"]')).toHaveText('SB');

    // Guide accordion, embed code block and copy-link tooltip.
    const guide = page.locator('.fest-guide');
    const accordionItems = guide.locator('cm-accordion-item');
    await expect(accordionItems).toHaveCount(3);
    await expect(accordionItems.nth(0)).toHaveJSProperty('open', true);
    await accordionItems.nth(1).locator('button').click();
    await expect(accordionItems.nth(1)).toHaveJSProperty('open', true);
    await expect(accordionItems.nth(0)).toHaveJSProperty('open', false);
    await expect(guide.locator('#fest-embed-code [part="code"]')).toContainText('<cm-segmented');
    await expect(guide.locator('#fest-embed-code .line')).toHaveCount(5);
    const copyTip = page.locator('#copy-programme-link').locator('xpath=ancestor::cm-tooltip');
    await page.locator('#copy-programme-link [part="base"]').focus();
    await expect(copyTip.locator('[slot="tooltip"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('#copy-programme-link').click();
    await expect(toastWithHeading(page, 'Programme link copied')).toBeVisible();

    // Stage filters
    await page.locator('#fest-stage-filter [data-value="main"]').click();
    await expect(page.locator('[data-visible-count]')).toHaveText('Showing 3 of 12');
    expect(
      await rows.evaluateAll((elements) =>
        elements.filter((row) => !(row as HTMLTableRowElement).hidden).map((row) => row.getAttribute('data-stage')),
      ),
    ).toEqual(['main', 'main', 'main']);
    await expect(page.locator('#fest-stage-filter')).toHaveJSProperty('value', 'main');
    await expect(page.locator('#fest-stage-filter [data-value="main"]')).toHaveAttribute('aria-checked', 'true');
    await page.locator('#fest-stage-filter [data-value="all"]').click();
    await expect(page.locator('[data-visible-count]')).toHaveText('Showing 12 of 12');

    // Tabs switch to the stages panel
    const tabs = page.locator('.fest-tabs');
    await tabs.locator('[slot="tab"][data-value="stages"]').click();
    await expect(tabs).toHaveJSProperty('value', 'stages');
    await expect(page.locator('.stage-card')).toHaveCount(6);
    await expect(page.locator('.stage-card').first()).toBeVisible();
    await expect(page.locator('.stage-card').first().locator('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '96');
    await tabs.locator('[slot="tab"][data-value="lineup"]').click();
    await expect(page.locator('.fest-table')).toBeVisible();

    // Export split button -> toast
    const exportSplit = page.locator('.fest-log__tools cm-split-button');
    await exportSplit.locator('[part="toggle"]').click();
    await expect(exportSplit).toHaveJSProperty('open', true);
    await expect(exportSplit.locator('button[data-value="CSV line-up"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    const exportToast = toastWithHeading(page, 'Programme export queued');
    await expect(exportToast.locator('[part="message"]')).toContainText('JSON timetable selected');

    // Add a late act: empty submit is blocked, filled submit adds a row and updates stats.
    await page.locator('[data-open-drawer="add-drawer"]').click();
    const drawer = page.locator('#add-drawer');
    await expect(drawer).toHaveJSProperty('open', true);
    await page.locator('[data-submit-act]').click();
    await expect(rows).toHaveCount(12);
    await expect(drawer).toHaveJSProperty('open', true);

    await page.locator('#act-form cm-input input').fill('Low Atlas');
    const stageCombo = page.locator('#act-form cm-combobox[name="stage"]');
    await stageCombo.locator('[part="control"]').click();
    await stageCombo.locator('[part="option"]', { hasText: 'Chapel' }).click();
    const daySelect = page.locator('#act-form cm-select[name="day"]');
    await daySelect.locator('[part="control"]').click();
    await daySelect.locator('[part="option"]', { hasText: 'Day 3' }).click();
    const timePicker = page.locator('#act-form cm-time-picker[name="settime"]');
    await timePicker.locator('[part="control"]').click();
    await timePicker.locator('[part="option"]', { hasText: '22:30' }).click();
    const genreInput = page.locator('#act-form cm-tag-input[name="genres"]');
    await genreInput.locator('[part="input"]').click();
    await genreInput.locator('[part="option"]', { hasText: 'Electronic' }).click();
    await page.keyboard.press('Escape');
    await page.locator('[data-submit-act]').click();

    await expect(drawer).toHaveJSProperty('open', false);
    await expect(rows).toHaveCount(13);
    await expect(rows.first().locator('td')).toHaveText(['22:30', 'Low Atlas', 'Chapel', 'Day 3', 'Late add']);
    await expect(page.locator('[data-filter-count="all"]')).toHaveText('13');
    await expect(page.locator('[data-filter-count="chapel"]')).toHaveText('3');
    await expect(page.locator('#fest-stage-chart [part="data"] li', { hasText: 'Chapel: 3' })).toHaveCount(1);
    await expect(page.locator('[data-visible-count]')).toHaveText('Showing 13 of 13');
    await expect(page.locator('[data-kpi-shows]')).toHaveAttribute('value', '49');
    await expect(page.locator('[data-kpi-soldout]')).toHaveAttribute('value', '21');
    await expect(page.locator('[data-kpi-late]')).toHaveAttribute('value', '04');
    await expect(page.locator('[data-kpi-shows]').locator('[part="value"]')).toHaveText('49');
    await expect(toastWithHeading(page, 'Late addition added').locator('[part="message"]')).toContainText(
      'Low Atlas · Chapel · Day 3 · Electronic. Late add.',
    );

    // The new row obeys the stage filter.
    await page.locator('#fest-stage-filter [data-value="chapel"]').click();
    await expect(page.locator('[data-visible-count]')).toHaveText('Showing 3 of 13');
    await expect(rows.first()).toBeVisible();

    // Adding an already sold-out act also bumps the sold-out KPI.
    await page.locator('[data-open-drawer="add-drawer"]').click();
    await expect(drawer).toHaveJSProperty('open', true);
    await page.locator('#act-form cm-input input').fill('Extra Act');
    await stageCombo.locator('[part="control"]').click();
    await stageCombo.locator('[part="option"]', { hasText: 'Garden' }).click();
    await page.locator('#act-form cm-switch').click();
    await page.locator('[data-submit-act]').click();
    await expect(drawer).toHaveJSProperty('open', false);
    await expect(rows).toHaveCount(14);
    await expect(rows.first().locator('td')).toHaveText(['TBA', 'Extra Act', 'Garden', 'Day 2', 'Sold out']);
    await expect(page.locator('[data-kpi-shows]')).toHaveAttribute('value', '50');
    await expect(page.locator('[data-kpi-soldout]')).toHaveAttribute('value', '22');
    await expect(page.locator('[data-kpi-late]')).toHaveAttribute('value', '05');
    await expect(page.locator('[data-filter-count="garden"]')).toHaveText('3');
    await expect(page.locator('[data-visible-count]')).toHaveText('Showing 14 of 14');
    await expect(page.locator('#fest-stage-chart [part="data"] li', { hasText: 'Garden: 3' })).toHaveCount(1);
  });
});

test.describe('actions', () => {
  test('quiet icon-only button is background-free and unstyled', async ({ page }) => {
    await page.goto('/docs/components/button/', { waitUntil: 'networkidle' });
    const button = page.locator('.demo-frame cm-button[variant="quiet"][icon-only]').first();
    const style = await button.evaluate((element) => {
      const base = element.shadowRoot!.querySelector<HTMLElement>('.btn')!;
      const computed = getComputedStyle(base);
      return {
        background: computed.backgroundColor,
        border: computed.borderTopColor,
        paddingInline: computed.paddingInline,
        underline: computed.textDecorationLine,
      };
    });
    expect(style.background).toBe('rgba(0, 0, 0, 0)');
    expect(style.border).toBe('rgba(0, 0, 0, 0)');
    expect(style.paddingInline).toBe('0px');
    expect(style.underline).toBe('none');
  });
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('pages do not overflow horizontally and the header menu navigates', async ({ page }) => {
    for (const path of ['/', '/docs/', '/docs/components/button/', '/playground/', '/showcase/festival/']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const sizes = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(sizes.scroll, path).toBeLessThanOrEqual(sizes.client);
    }

    await page.goto('/', { waitUntil: 'networkidle' });
    const menu = page.locator('.site-header cm-menu');
    await menu.locator('[part="trigger"]').click();
    await expect(menu).toHaveJSProperty('open', true);
    const panelBox = await menu.locator('[part="panel"]').boundingBox();
    expect(panelBox).not.toBeNull();
    expect(panelBox!.x).toBeGreaterThanOrEqual(0);
    expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(390);
    await menu.locator('a', { hasText: 'Playground' }).click();
    await page.waitForURL(/\/playground\/?$/);
    await expect(page.locator('h1')).toContainText('Tune the');
  });
});

test.describe('prepress decor', () => {
  test('corner cuts, motifs and crop-mark subsets render on the docs and landing pages', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/docs/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelectorAll('[defer-hydration]').length === 0);

    const cutTile = page.locator('.decor-demo cm-tile[cut="tl"]');
    const cutData = page.locator('.decor-demo [data-cut="br"]');
    for (const locator of [cutTile, cutData]) {
      const clip = await locator.evaluate((element) => getComputedStyle(element).clipPath);
      expect(clip.startsWith('polygon(')).toBe(true);
    }

    const motifs = await page.locator('.decor-demo__motifs').evaluate((root) => {
      const hatch = root.querySelector<HTMLElement>('.cm-hatch')!;
      const bars = root.querySelectorAll<HTMLElement>('.cm-bars')[0]!;
      const horizontal = root.querySelectorAll<HTMLElement>('.cm-bars')[1]!;
      const ticks = root.querySelector<HTMLElement>('.cm-ticks')!;
      return {
        hatch: getComputedStyle(hatch).backgroundImage,
        hatchSize: [hatch.getBoundingClientRect().width, hatch.getBoundingClientRect().height],
        bars: getComputedStyle(bars).backgroundImage,
        barsSize: [bars.getBoundingClientRect().width, bars.getBoundingClientRect().height],
        horizontal: getComputedStyle(horizontal).backgroundImage,
        horizontalSize: [horizontal.getBoundingClientRect().width, horizontal.getBoundingClientRect().height],
        ticks: getComputedStyle(ticks).backgroundImage,
      };
    });
    expect(motifs.hatch).toContain('repeating-linear-gradient');
    expect(motifs.bars).toContain('repeating-linear-gradient');
    expect(motifs.horizontal).toContain('repeating-linear-gradient');
    expect(motifs.ticks.split('repeating-linear-gradient').length - 1).toBe(2);
    expect(motifs.hatchSize).toEqual([48, 48]);
    expect(motifs.barsSize[0]).toBeCloseTo(27, 1);
    expect(motifs.barsSize[1]).toBeCloseTo(32, 1);
    expect(motifs.horizontalSize[0]).toBeCloseTo(32, 1);
    expect(motifs.horizontalSize[1]).toBeCloseTo(5 * (3 + 5) - 5, 1);

    const marks = page.locator('cm-cropmarks[corners="tl br"]');
    const shown = await marks.evaluate((element) =>
      ['tl', 'tr', 'bl', 'br'].map(
        (corner) => getComputedStyle(element.shadowRoot!.querySelector(`[part~="mark-${corner}"]`)!).display,
      ),
    );
    expect(shown).toEqual(['block', 'none', 'none', 'block']);

    await page.goto('/', { waitUntil: 'networkidle' });
    const installClip = await page.locator('.install-tile').evaluate((element) => getComputedStyle(element).clipPath);
    expect(installClip.startsWith('polygon(')).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('v1.0 components and hardening', () => {
  test('code block renders source and line numbers, copies and fires cm-code-copy', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/docs/components/code-block/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelectorAll('[defer-hydration]').length === 0);
    const block = page.locator('#code-block-demo');
    await expect(block.locator('[part="code"]')).toContainText('<cm-tile tone="grass">');
    await expect(block.locator('.line')).toHaveCount(3);
    await expect(block.locator('[part="copy"]')).toContainText('Copy');

    await block.locator('[part="copy"]').focus();
    await page.keyboard.press('Enter');
    await expect(block.locator('[part="copy"]')).toContainText('Copied');
    await expect(block.locator('[part="copy"]')).toHaveAttribute('aria-label', 'Code copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('<cm-tile tone="grass">');
    await expect(page.locator('[data-code-copy-status]')).toHaveText('Copied to clipboard.');

    const noCopy = await page.locator('cm-code-block[label="Terminal"]').evaluate((element) => ({
      button: element.shadowRoot?.querySelector('[part="copy"]') ?? null,
      text: element.shadowRoot?.querySelector('[part="code"]')?.textContent ?? '',
    }));
    expect(noCopy.button).toBeNull();
    expect(noCopy.text).toContain('npm install cropmark');
    expect(errors).toEqual([]);
  });

  test('time picker opens in the top layer, selects with pointer and keyboard and validates forms', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/docs/components/time-picker/', { waitUntil: 'networkidle' });
    const picker = page.locator('#time-picker-demo');
    const trigger = picker.locator('[part="control"]');
    await expect(trigger).toContainText('19:30');

    await trigger.click();
    await expect(picker).toHaveJSProperty('open', true);
    const panel = picker.locator('[part="panel"]');
    await expect(panel).toBeVisible();
    await expect(panel.locator('[part="option"]')).toHaveCount(60);

    await panel.locator('[part="option"]', { hasText: '20:15' }).click();
    await expect(picker).toHaveJSProperty('value', '20:15');
    await expect(trigger).toContainText('20:15');
    await expect(page.locator('[data-time-value]')).toHaveText('Selected: 20:15.');
    await expect(picker).toHaveJSProperty('open', false);

    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(picker).toHaveJSProperty('value', '20:30');
    await expect(trigger).toBeFocused();

    const form = page.locator('#time-form-demo');
    const field = page.locator('#time-form-field');
    await field.evaluate((element: HTMLElement & { value: string }) => {
      element.value = '';
    });
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await field.evaluate((element: HTMLElement & { value: string }) => {
      element.value = '21:30';
    });
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('start'))).toBe('21:30');
    await form.locator('cm-button[type="submit"]').click();
    await expect(page.locator('[data-time-form-status]')).toHaveText('Submitted: 21:30.');
    await form.evaluate((element: HTMLFormElement) => element.reset());
    await expect(field).toHaveJSProperty('value', '18:00');
    await expect(page.locator('[data-time-form-status]')).toHaveText('Reset: 18:00.');
    expect(errors).toEqual([]);
  });

  test('tag input toggles options, removes with Backspace and button, adds custom tags and validates forms', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/docs/components/tag-input/', { waitUntil: 'networkidle' });
    const tag = page.locator('#tag-input-demo');
    const input = tag.locator('[part="input"]');
    await expect(tag.locator('[part="tag"]')).toHaveCount(2);
    await expect(tag.locator('[part="tag"]').first()).toContainText('Main Stage');

    await input.click();
    await expect(tag).toHaveJSProperty('open', true);
    const panel = tag.locator('[part="panel"]');
    await expect(panel).toBeVisible();
    await panel.locator('[part="option"]', { hasText: 'Chapel' }).click();
    await expect(tag).toHaveJSProperty('value', 'main,harbour,chapel');
    await expect(tag.locator('[part="tag"]')).toHaveCount(3);
    await expect(page.locator('[data-tag-value]')).toHaveText('Selected: Main Stage, Harbour, Chapel.');

    await input.fill('gar');
    await page.keyboard.press('Enter');
    await expect(tag).toHaveJSProperty('value', 'main,harbour,chapel,garden');

    await tag.locator('[part="tag"]', { hasText: 'Harbour' }).locator('[part="remove"]').click();
    await expect(tag).toHaveJSProperty('value', 'main,chapel,garden');

    await input.focus();
    await page.keyboard.press('Backspace');
    await expect(tag).toHaveJSProperty('value', 'main,chapel');

    await input.click();
    await panel.locator('[part="option"]', { hasText: 'Main Stage' }).click();
    await expect(tag).toHaveJSProperty('value', 'chapel');
    await page.keyboard.press('Escape');
    await expect(tag).toHaveJSProperty('open', false);

    const custom = page.locator('cm-tag-input[allow-custom]').first();
    const customInput = custom.locator('[part="input"]');
    await customInput.click();
    await customInput.fill('New Act');
    await page.keyboard.press('Enter');
    await expect(custom).toHaveJSProperty('value', 'mara-vane,New Act');

    const form = page.locator('#tag-form-demo');
    const field = page.locator('#tag-form-field');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    await field.locator('[part="input"]').fill('late');
    await page.keyboard.press('Enter');
    expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('stages'))).toBe('late');
    await form.locator('cm-button[type="submit"]').click();
    await expect(page.locator('[data-tag-form-status]')).toHaveText('Submitted: late.');
    await form.evaluate((element: HTMLFormElement) => element.reset());
    await expect(field).toHaveJSProperty('value', '');
    await expect(page.locator('[data-tag-form-status]')).toHaveText('Reset: empty.');
    expect(errors).toEqual([]);
  });

  test('RTL mirrors the switch and keeps documentation pages inside the viewport', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/docs/components/switch/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
    });
    const sw = page.locator('.demo-frame cm-switch').first();
    const positions = async () =>
      sw.evaluate((element) => {
        const root = element.shadowRoot!;
        const thumb = root.querySelector<HTMLElement>('.thumb')!.getBoundingClientRect();
        const control = root.querySelector<HTMLElement>('.control')!.getBoundingClientRect();
        return {
          thumbCenter: thumb.left + thumb.width / 2,
          controlCenter: control.left + control.width / 2,
        };
      });
    const checked = await positions();
    expect(checked.thumbCenter).toBeLessThan(checked.controlCenter);
    await sw.click();
    await expect(sw).toHaveJSProperty('checked', false);
    const unchecked = await positions();
    expect(unchecked.thumbCenter).toBeGreaterThan(unchecked.controlCenter);

    await page.goto('/docs/components/tag-input/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    ).toBe(true);
  });

  test('public pages are server-rendered with declarative shadow DOM', async ({ request }) => {
    const response = await request.get('/docs/components/tag-input/');
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('<cm-tag-input');
    expect(html).toContain('shadowrootmode="open"');
    expect(html).toContain('part="control"');
  });
});
