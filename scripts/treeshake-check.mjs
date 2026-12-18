/**
 * Verifies the tree-shaking promise:
 *  - one component import yields one component (no other cm-* registrations)
 *  - reports minified + gzip sizes for the record
 *
 * Run: npm run test:treeshake
 */
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const cases = [
  { name: 'tile', source: "import 'cropmark/tile';", tag: 'cm-tile', forbidden: ['cm-button', 'cm-dialog', 'cm-tabs', 'cm-toast'] },
  { name: 'button', source: "import 'cropmark/button';", tag: 'cm-button', forbidden: ['cm-tile', 'cm-dialog', 'cm-tabs', 'cm-toast', 'cm-menu'] },
  { name: 'toast', source: "import { toast } from 'cropmark/toast'; globalThis.show = toast;", tag: 'cm-toast', forbidden: ['cm-button', 'cm-dialog', 'cm-tabs', 'cm-tile'] },
  { name: 'menu', source: "import 'cropmark/menu';", tag: 'cm-menu', forbidden: ['cm-button', 'cm-dialog', 'cm-tabs', 'cm-toast', 'cm-tooltip'] },
  { name: 'select', source: "import 'cropmark/select';", tag: 'cm-select', forbidden: ['cm-menu', 'cm-button', 'cm-dialog', 'cm-input', 'cm-radio-group'] },
  { name: 'radio', source: "import 'cropmark/radio-group';", tag: 'cm-radio-group', required: ['cm-radio'], forbidden: ['cm-select', 'cm-button', 'cm-checkbox', 'cm-dialog'] },
  { name: 'textarea', source: "import 'cropmark/textarea';", tag: 'cm-textarea', forbidden: ['cm-input', 'cm-select', 'cm-button', 'cm-dialog'] },
  { name: 'callout', source: "import 'cropmark/callout';", tag: 'cm-callout', forbidden: ['cm-toast', 'cm-tile', 'cm-button', 'cm-dialog'] },
  { name: 'table', source: "import 'cropmark/table';", tag: 'cm-table', forbidden: ['cm-tile', 'cm-button', 'cm-dialog', 'cm-pagination', 'cm-menu'] },
  { name: 'pager', source: "import 'cropmark/pagination';", tag: 'cm-pagination', forbidden: ['cm-table', 'cm-button', 'cm-dialog', 'cm-tabs', 'cm-breadcrumbs'] },
  { name: 'crumbs', source: "import 'cropmark/breadcrumbs';", tag: 'cm-breadcrumbs', required: ['cm-breadcrumb'], forbidden: ['cm-tabs', 'cm-menu', 'cm-pagination', 'cm-button'] },
  { name: 'slider', source: "import 'cropmark/slider';", tag: 'cm-slider', forbidden: ['cm-input', 'cm-select', 'cm-button', 'cm-dialog'] },
  { name: 'combobox', source: "import 'cropmark/combobox';", tag: 'cm-combobox', forbidden: ['cm-button', 'cm-input', 'cm-dialog', 'cm-radio-group'] },
  { name: 'date-picker', source: "import 'cropmark/date-picker';", tag: 'cm-date-picker', required: ['cm-calendar'], forbidden: ['cm-input', 'cm-select', 'cm-button', 'cm-dialog'] },
  { name: 'popover', source: "import 'cropmark/popover';", tag: 'cm-popover', forbidden: ['cm-dialog', 'cm-menu', 'cm-tooltip', 'cm-button'] },
  { name: 'drawer', source: "import 'cropmark/drawer';", tag: 'cm-drawer', forbidden: ['cm-dialog', 'cm-toast', 'cm-tile', 'cm-button'] },
  { name: 'avatar', source: "import 'cropmark/avatar';", tag: 'cm-avatar', forbidden: ['cm-tile', 'cm-badge', 'cm-button', 'cm-dialog'] },
  { name: 'number', source: "import 'cropmark/number-input';", tag: 'cm-number-input', forbidden: ['cm-input', 'cm-slider', 'cm-button', 'cm-dialog'] },
  { name: 'upload', source: "import 'cropmark/file-upload';", tag: 'cm-file-upload', forbidden: ['cm-input', 'cm-button', 'cm-toast', 'cm-dialog'] },
  { name: 'date-range', source: "import 'cropmark/date-range';", tag: 'cm-date-range', required: ['cm-calendar'], forbidden: ['cm-date-picker', 'cm-input', 'cm-select', 'cm-dialog'] },
  { name: 'skeleton', source: "import 'cropmark/skeleton';", tag: 'cm-skeleton', forbidden: ['cm-progress', 'cm-spinner', 'cm-callout', 'cm-tile'] },
  { name: 'divider', source: "import 'cropmark/divider';", tag: 'cm-divider', forbidden: ['cm-tile', 'cm-button', 'cm-callout', 'cm-table'] },
  { name: 'split', source: "import 'cropmark/split-button';", tag: 'cm-split-button', forbidden: ['cm-menu"', 'cm-button', 'cm-dialog', 'cm-popover'] },
  { name: 'kbd', source: "import 'cropmark/kbd';", tag: 'cm-kbd', forbidden: ['cm-badge', 'cm-code', 'cm-button', 'cm-tile'] },
  { name: 'sparkline', source: "import 'cropmark/sparkline';", tag: 'cm-sparkline', forbidden: ['cm-bar-chart', 'cm-heatmap', 'cm-stacked-bar', 'cm-tile'] },
  { name: 'bar-chart', source: "import 'cropmark/bar-chart';", tag: 'cm-bar-chart', forbidden: ['cm-sparkline', 'cm-heatmap', 'cm-stacked-bar', 'cm-table'] },
  { name: 'heatmap', source: "import 'cropmark/heatmap';", tag: 'cm-heatmap', forbidden: ['cm-bar-chart', 'cm-sparkline', 'cm-stacked-bar', 'cm-table'] },
  { name: 'stacked-bar', source: "import 'cropmark/stacked-bar';", tag: 'cm-stacked-bar', forbidden: ['cm-progress', 'cm-bar-chart', 'cm-sparkline', 'cm-heatmap'] },
  { name: 'segmented', source: "import 'cropmark/segmented';", tag: 'cm-segmented', forbidden: ['cm-button', 'cm-tabs', 'cm-menu', 'cm-dialog'] },
  { name: 'chip', source: "import 'cropmark/chip';", tag: 'cm-chip', forbidden: ['cm-badge', 'cm-button', 'cm-tile', 'cm-dialog'] },
  { name: 'spinner', source: "import 'cropmark/spinner';", tag: 'cm-spinner', forbidden: ['cm-progress', 'cm-skeleton', 'cm-callout', 'cm-tile'] },
  { name: 'empty', source: "import 'cropmark/empty';", tag: 'cm-empty', forbidden: ['cm-tile', 'cm-callout', 'cm-skeleton', 'cm-button'] },
  { name: 'marks', source: "import 'cropmark/cropmarks';", tag: 'cm-cropmarks', forbidden: ['cm-tile', 'cm-button', 'cm-dialog', 'cm-tabs', 'cm-toast'] },
  { name: 'badge', source: "import 'cropmark/badge';", tag: 'cm-badge', forbidden: ['cm-button', 'cm-tile', 'cm-chip', 'cm-dialog'] },
  { name: 'stat', source: "import 'cropmark/stat';", tag: 'cm-stat', forbidden: ['cm-tile', 'cm-progress', 'cm-button', 'cm-badge'] },
  { name: 'progress', source: "import 'cropmark/progress';", tag: 'cm-progress', forbidden: ['cm-stat', 'cm-spinner', 'cm-button', 'cm-tile'] },
  { name: 'input', source: "import 'cropmark/input';", tag: 'cm-input', forbidden: ['cm-textarea', 'cm-select', 'cm-button', 'cm-dialog'] },
  { name: 'checkbox', source: "import 'cropmark/checkbox';", tag: 'cm-checkbox', forbidden: ['cm-switch', 'cm-radio-group', 'cm-button', 'cm-dialog'] },
  { name: 'switch', source: "import 'cropmark/switch';", tag: 'cm-switch', forbidden: ['cm-checkbox', 'cm-radio-group', 'cm-button', 'cm-dialog'] },
  { name: 'tabs', source: "import 'cropmark/tabs';", tag: 'cm-tabs', forbidden: ['cm-accordion', 'cm-menu', 'cm-button', 'cm-dialog'] },
  { name: 'accordion', source: "import 'cropmark/accordion';", tag: 'cm-accordion', required: ['cm-accordion-item'], forbidden: ['cm-tabs', 'cm-menu', 'cm-button', 'cm-dialog'] },
  { name: 'dialog', source: "import 'cropmark/dialog';", tag: 'cm-dialog', forbidden: ['cm-drawer', 'cm-popover', 'cm-button', 'cm-toast'] },
  { name: 'tooltip', source: "import 'cropmark/tooltip';", tag: 'cm-tooltip', forbidden: ['cm-popover', 'cm-dialog', 'cm-button', 'cm-menu'] },
  { name: 'tag-input', source: "import 'cropmark/tag-input';", tag: 'cm-tag-input', forbidden: ['cm-combobox', 'cm-select', 'cm-chip', 'cm-input', 'cm-dialog'] },
  { name: 'time-picker', source: "import 'cropmark/time-picker';", tag: 'cm-time-picker', forbidden: ['cm-date-picker', 'cm-select', 'cm-input', 'cm-dialog', 'cm-calendar'] },
  { name: 'code-block', source: "import 'cropmark/code-block';", tag: 'cm-code-block', forbidden: ['cm-button', 'cm-tile', 'cm-dialog', 'cm-kbd'] },
];

const exportedComponents = Object.keys(JSON.parse(readFileSync(resolve(root, 'packages/core/package.json'), 'utf8')).exports)
  .filter((entry) => entry.startsWith('./') && !['./tokens.css', './layout.css', './decor.css', './fonts/*', './icons'].includes(entry))
  .map((entry) => entry.slice(2))
  .sort();
const testedComponents = [...new Set(cases.flatMap((testCase) => [...testCase.source.matchAll(/cropmark\/([\w-]+)/g)].map((match) => match[1])))].sort();
if (JSON.stringify(exportedComponents) !== JSON.stringify(testedComponents)) {
  console.error('Tree-shaking check does not cover every component export.');
  console.error('  exported:', exportedComponents.join(', '));
  console.error('  tested:  ', testedComponents.join(', '));
  process.exit(1);
}

function containsTag(text, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![-\\w])${escaped}(?![-\\w])`).test(text);
}

const results = [];
let failed = false;

for (const testCase of cases) {
  const result = await build({
    stdin: { contents: testCase.source, resolveDir: root, loader: 'js' },
    bundle: true,
    minify: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    treeShaking: true,
    legalComments: 'none',
    logLevel: 'silent',
  });

  const code = Buffer.from(result.outputFiles[0].contents);
  const text = code.toString('utf8');
  const gzip = gzipSync(code, { level: 9 }).length;
  const hasTag = containsTag(text, testCase.tag);
  const missingRequired = (testCase.required ?? []).filter((tag) => !containsTag(text, tag));
  const leaked = testCase.forbidden.filter((tag) => containsTag(text, tag));
  const ok = hasTag && missingRequired.length === 0 && leaked.length === 0;
  if (!ok) failed = true;

  results.push({ name: testCase.name, rawKb: code.length / 1024, gzipKb: gzip / 1024, hasTag, missingRequired, leaked, ok });
}

const tokens = readFileSync(resolve(root, 'packages/core/dist/tokens.css'));
const tokensGzip = gzipSync(tokens, { level: 9 }).length;
const layout = readFileSync(resolve(root, 'packages/core/dist/layout.css'));
const layoutGzip = gzipSync(layout, { level: 9 }).length;
const decor = readFileSync(resolve(root, 'packages/core/dist/decor.css'));
const decorGzip = gzipSync(decor, { level: 9 }).length;

console.log('Tree-shaking check\n');
for (const result of results) {
  const status = result.ok ? 'PASS' : 'FAIL';
  console.log(
    `${status}  ${result.name.padEnd(7)} ${result.rawKb.toFixed(1).padStart(5)} kB min  ${result.gzipKb.toFixed(1).padStart(4)} kB gzip  ` +
      (result.ok
        ? 'only its own element'
        : `missing=${[...(!result.hasTag ? ['tag'] : []), ...result.missingRequired].join(',') || 'none'} leaked=${result.leaked.join(',') || 'none'}`),
  );
}
console.log(`\nCSS   tokens.css ${(tokens.length / 1024).toFixed(1)} kB min / ${(tokensGzip / 1024).toFixed(1)} kB gzip`);
console.log(`CSS   layout.css ${(layout.length / 1024).toFixed(1)} kB min / ${(layoutGzip / 1024).toFixed(1)} kB gzip`);
console.log(`CSS   decor.css  ${(decor.length / 1024).toFixed(1)} kB min / ${(decorGzip / 1024).toFixed(1)} kB gzip`);

if (failed) {
  console.error('\nTree-shaking check failed.');
  process.exit(1);
}
