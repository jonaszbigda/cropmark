import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ICON_NAMES, ICON_PATHS } from '../dist/icons.js';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

const COMPONENTS = [
  'tile',
  'button',
  'badge',
  'stat',
  'progress',
  'input',
  'checkbox',
  'switch',
  'tabs',
  'accordion',
  'menu',
  'dialog',
  'tooltip',
  'toast',
  'select',
  'radio-group',
  'textarea',
  'callout',
  'table',
  'pagination',
  'breadcrumbs',
  'slider',
  'combobox',
  'date-picker',
  'popover',
  'drawer',
  'avatar',
  'number-input',
  'file-upload',
  'date-range',
  'skeleton',
  'divider',
  'split-button',
  'kbd',
  'sparkline',
  'bar-chart',
  'heatmap',
  'stacked-bar',
  'segmented',
  'chip',
  'spinner',
  'empty',
  'tag-input',
  'time-picker',
  'code-block',
];

test('package: every component has its own export entry and built module', () => {
  for (const name of COMPONENTS) {
    const entry = pkg.exports[`./${name}`];
    assert.ok(entry, `missing export for ${name}`);
    assert.ok(existsSync(resolve(root, entry.import)), `missing built module for ${name}: ${entry.import}`);
    assert.ok(existsSync(resolve(root, entry.types)), `missing declarations for ${name}: ${entry.types}`);
  }
});

test('package: helpers have their own export entry and built module', () => {
  const entry = pkg.exports['./cropmarks'];
  assert.ok(entry, 'missing export for cropmarks helper');
  assert.ok(existsSync(resolve(root, entry.import)));
  assert.ok(existsSync(resolve(root, entry.types)));
});

test('package: bundled fonts are exported and present in the build', () => {
  assert.ok(pkg.exports['./fonts/*']);
  const css = readFileSync(resolve(root, 'dist/tokens.css'), 'utf8');
  const urls = [...css.matchAll(/url\("\.\/(fonts\/[^"]+)"\)/g)].map((match) => match[1]);
  assert.equal(urls.length, 8);
  for (const url of urls) {
    assert.ok(existsSync(resolve(root, 'dist', url)), `missing built font ${url}`);
  }
  assert.ok(existsSync(resolve(root, 'dist/fonts/OFL-Archivo.txt')));
  assert.ok(existsSync(resolve(root, 'dist/fonts/OFL-IBMPlexMono.txt')));
});

test('package: tokens, layout and decor CSS are exported and built', () => {
  assert.ok(pkg.exports['./tokens.css']);
  assert.ok(pkg.exports['./layout.css']);
  assert.ok(pkg.exports['./decor.css']);
  assert.ok(existsSync(resolve(root, 'dist/tokens.css')));
  assert.ok(existsSync(resolve(root, 'dist/layout.css')));
  assert.ok(existsSync(resolve(root, 'dist/decor.css')));
});

test('package: ESM-only, side-effect entries declared, no runtime dependency beyond Lit', () => {
  assert.equal(pkg.type, 'module');
  assert.ok(Array.isArray(pkg.sideEffects));
  assert.ok(pkg.sideEffects.includes('./dist/components/*.js'));
  assert.deepEqual(Object.keys(pkg.dependencies), ['lit']);
});

test('package: there is no root barrel entry that pulls in every component', () => {
  assert.equal(pkg.exports['.'], undefined);
  assert.equal(pkg.main, undefined);
});

test('icons: icon set is populated and every icon has path data', () => {
  assert.ok(ICON_NAMES.length >= 24);
  for (const name of ICON_NAMES) {
    assert.ok(Array.isArray(ICON_PATHS[name]) && ICON_PATHS[name].length > 0, `icon ${name} has no paths`);
    for (const d of ICON_PATHS[name]) assert.match(d, /^[Mm]/);
  }
  for (const required of ['arrow-right', 'check', 'x', 'copy', 'chevron-down', 'rotate', 'warning', 'alert', 'clock']) {
    assert.ok(ICON_NAMES.includes(required), `missing required icon ${required}`);
  }
});

test('docs: every component has a docs entry, demo file and page wiring', () => {
  const docsPath = resolve(root, '../../apps/site/src/data/components.ts');
  const docs = readFileSync(docsPath, 'utf8');
  const docSlugs = [...docs.matchAll(/slug: '([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual([...docSlugs].sort(), [...COMPONENTS].sort());

  const demoIndex = readFileSync(resolve(root, '../../apps/site/src/components/ComponentDemo.astro'), 'utf8');
  const docPage = readFileSync(resolve(root, '../../apps/site/src/pages/docs/components/[slug].astro'), 'utf8');
  const demoDir = resolve(root, '../../apps/site/src/components/demos');

  for (const name of COMPONENTS) {
    const pascal = name
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
    assert.ok(
      existsSync(resolve(demoDir, `${pascal}Demo.astro`)),
      `missing demo file for ${name}: ${pascal}Demo.astro`,
    );
    assert.ok(demoIndex.includes(`slug === '${name}'`), `ComponentDemo is not wired for ${name}`);
    assert.ok(docPage.includes(`import 'cropmark/${name}'`), `[slug].astro does not import cropmark/${name}`);
  }
});

test('package: every built component module imports in Node without a DOM (SSR-safe)', async () => {
  for (const name of [...COMPONENTS, 'cropmarks']) {
    const moduleUrl = pathToFileURL(resolve(root, 'dist/components', `${name}.js`)).href;
    await import(moduleUrl);
  }
});
