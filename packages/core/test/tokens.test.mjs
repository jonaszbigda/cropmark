import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const css = readFileSync(resolve(root, 'src/tokens.css'), 'utf8');

function channel(value) {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  const r = channel((value >> 16) & 255);
  const g = channel((value >> 8) & 255);
  const b = channel(value & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function toneBlocks() {
  const blocks = new Map();
  const pattern = /\[tone="([a-z]+)"\],\s*\[data-tone="\1"\]\s*\{([^}]+)\}/g;
  for (const match of css.matchAll(pattern)) {
    if (match[1] === 'custom') continue;
    const vars = {};
    for (const declaration of match[2].matchAll(/(--cm-tone-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) {
      vars[declaration[1]] = declaration[2];
    }
    blocks.set(match[1], vars);
  }
  return blocks;
}

test('tokens: structural decisions are present', () => {
  assert.match(css, /--cm-gutter:\s*4px;/);
  assert.match(css, /--cm-radius:\s*0px;/);
  assert.match(css, /--cm-space-1:\s*0\.25rem;/);
});

test('tokens: custom tone, explicit light resets and gradient hook exist', () => {
  assert.match(css, /\[tone="custom"\],\s*\[data-tone="custom"\]/);
  assert.match(css, /--cm-custom-bg\b/);
  assert.match(css, /--cm-custom-fg\b/);
  assert.match(css, /\[data-theme="light"\]\s*\{/);
  assert.match(css, /--cm-gradient:\s*initial;/);
  assert.match(css, /\.cm-gradient-text\s*\{/);
  assert.doesNotMatch(css, /:root\s*\{[^}]*--cm-gradient:/);
});

test('tokens: surface outlines are off by default and edges are configurable', () => {
  assert.match(css, /--cm-edge:\s*0px;/);
  assert.match(css, /--cm-edge-color:\s*currentColor;/);
  assert.match(css, /--cm-dialog-edge:\s*6px;/);
  assert.match(css, /--cm-accordion-edge:\s*3px;/);
  assert.match(css, /--cm-menu-edge:\s*2px;/);
  assert.match(css, /--cm-select-edge:\s*2px;/);
  assert.match(css, /--cm-popover-edge:\s*2px;/);
  assert.match(css, /--cm-drawer-edge:\s*4px;/);
  assert.match(css, /--cm-callout-edge:\s*4px;/);
  assert.match(css, /--cm-table-edge:\s*2px;/);
  assert.match(css, /--cm-divider-edge:\s*2px;/);
});

test('tokens: components consume the configurable edge tokens', () => {
  const toast = readFileSync(resolve(root, 'src/components/toast.ts'), 'utf8');
  const tile = readFileSync(resolve(root, 'src/components/tile.ts'), 'utf8');
  const dialog = readFileSync(resolve(root, 'src/components/dialog.ts'), 'utf8');
  const menu = readFileSync(resolve(root, 'src/components/menu.ts'), 'utf8');
  const accordion = readFileSync(resolve(root, 'src/components/accordion.ts'), 'utf8');
  const select = readFileSync(resolve(root, 'src/components/select.ts'), 'utf8');
  const callout = readFileSync(resolve(root, 'src/components/callout.ts'), 'utf8');
  const table = readFileSync(resolve(root, 'src/components/table.ts'), 'utf8');
  const popover = readFileSync(resolve(root, 'src/components/popover.ts'), 'utf8');
  const drawer = readFileSync(resolve(root, 'src/components/drawer.ts'), 'utf8');
  const combobox = readFileSync(resolve(root, 'src/components/combobox.ts'), 'utf8');
  const datePicker = readFileSync(resolve(root, 'src/components/date-picker.ts'), 'utf8');
  const dateRange = readFileSync(resolve(root, 'src/components/date-range.ts'), 'utf8');
  const divider = readFileSync(resolve(root, 'src/components/divider.ts'), 'utf8');
  assert.match(toast, /border:\s*var\(--cm-edge\) solid var\(--cm-edge-color\)/);
  assert.match(tile, /border:\s*var\(--cm-edge\) solid var\(--cm-edge-color\)/);
  assert.match(dialog, /var\(--cm-dialog-edge\)/);
  assert.match(menu, /var\(--cm-menu-edge\)/);
  assert.match(accordion, /var\(--cm-accordion-edge\)/);
  assert.match(select, /var\(--cm-select-edge\)/);
  assert.match(callout, /var\(--cm-callout-edge\)/);
  assert.match(table, /var\(--cm-table-edge\)/);
  assert.match(popover, /var\(--cm-popover-edge\)/);
  assert.match(drawer, /var\(--cm-drawer-edge\)/);
  assert.match(combobox, /var\(--cm-select-edge\)/);
  assert.match(datePicker, /var\(--cm-popover-edge\)/);
  assert.match(dateRange, /var\(--cm-popover-edge\)/);
  assert.match(divider, /var\(--cm-divider-edge\)/);
});

test('tokens: new utility parts stay flat, square and motion-switched', () => {
  const segmented = readFileSync(resolve(root, 'src/components/segmented.ts'), 'utf8');
  const chip = readFileSync(resolve(root, 'src/components/chip.ts'), 'utf8');
  const spinner = readFileSync(resolve(root, 'src/components/spinner.ts'), 'utf8');
  const empty = readFileSync(resolve(root, 'src/components/empty.ts'), 'utf8');
  for (const source of [segmented, chip, empty]) {
    assert.match(source, /border-radius:\s*0;/);
    for (const match of source.matchAll(/border-radius:\s*([^;]+);/g)) {
      assert.equal(match[1].trim(), '0', 'new parts keep 0px corners');
    }
  }
  assert.match(spinner, /background:\s*currentColor;/);
  assert.match(spinner, /prefers-reduced-motion:\s*reduce/);
  assert.match(segmented, /prefers-reduced-motion:\s*reduce/);
  assert.match(chip, /prefers-reduced-motion:\s*reduce/);
});

test('tokens: bundled font declarations resolve to shipping WOFF2 files', () => {
  const urls = [...css.matchAll(/url\("\.\/(fonts\/[^"]+)"\)/g)].map((match) => match[1]);
  assert.equal(urls.length, 8);
  assert.match(css, /font-family:\s*"Archivo Variable"/);
  assert.match(css, /font-weight:\s*100 900;/);
  assert.match(css, /font-family:\s*"IBM Plex Mono"/);
  for (const url of urls) {
    assert.ok(existsSync(resolve(root, 'src', url)), `missing bundled font ${url}`);
  }
  assert.ok(existsSync(resolve(root, 'src/fonts/OFL-Archivo.txt')));
  assert.ok(existsSync(resolve(root, 'src/fonts/OFL-IBMPlexMono.txt')));
});

test('tokens: all eight tones define the full contract', () => {
  const blocks = toneBlocks();
  assert.deepEqual([...blocks.keys()].sort(), ['clay', 'cobalt', 'grass', 'ink', 'paper', 'plum', 'sky', 'sun']);
  for (const [name, vars] of blocks) {
    for (const key of [
      '--cm-tone-bg',
      '--cm-tone-fg',
      '--cm-tone-muted',
      '--cm-tone-quiet',
      '--cm-tone-quiet-fg',
      '--cm-tone-strong',
      '--cm-tone-strong-fg',
      '--cm-tone-focus',
    ]) {
      assert.match(vars[key] ?? '', /^#[0-9a-f]{6}$/i, `${name} is missing ${key}`);
    }
  }
});

test('tokens: every tone passes text contrast (4.5:1)', () => {
  for (const [name, vars] of toneBlocks()) {
    const checks = [
      ['bg/fg', vars['--cm-tone-bg'], vars['--cm-tone-fg']],
      ['bg/muted', vars['--cm-tone-bg'], vars['--cm-tone-muted']],
      ['quiet/quiet-fg', vars['--cm-tone-quiet'], vars['--cm-tone-quiet-fg']],
      ['strong/strong-fg', vars['--cm-tone-strong'], vars['--cm-tone-strong-fg']],
    ];
    for (const [label, background, foreground] of checks) {
      const ratio = contrast(background, foreground);
      assert.ok(ratio >= 4.5, `${name} ${label} contrast is ${ratio.toFixed(2)}, expected >= 4.5`);
    }
  }
});

test('tokens: focus rings pass non-text contrast (3:1)', () => {
  for (const [name, vars] of toneBlocks()) {
    const ratio = contrast(vars['--cm-tone-bg'], vars['--cm-tone-focus']);
    assert.ok(ratio >= 3, `${name} focus ring contrast is ${ratio.toFixed(2)}, expected >= 3`);
  }
});

test('tokens: the semantic accent passes text contrast', () => {
  const raw = new Map();
  for (const match of css.matchAll(/--cm-([a-z]+):\s*(#[0-9a-f]{6});/gi)) {
    raw.set(match[1], match[2]);
  }
  const value = (name) => {
    const declaration = css.match(new RegExp(`--cm-${name}:\\s*([^;]+);`))?.[1]?.trim();
    if (!declaration) return undefined;
    if (declaration.startsWith('#')) return declaration;
    const alias = declaration.match(/^var\(--cm-([a-z]+)\)$/)?.[1];
    return alias ? raw.get(alias) : undefined;
  };
  const action = value('action');
  const actionFg = value('action-fg');
  assert.ok(action && actionFg, 'action tokens should resolve to hex colours');
  assert.ok(contrast(action, actionFg) >= 4.5);
});
