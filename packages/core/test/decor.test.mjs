import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const decor = readFileSync(resolve(root, 'src/decor.css'), 'utf8');
const tile = readFileSync(resolve(root, 'src/components/tile.ts'), 'utf8');
const cropmarks = readFileSync(resolve(root, 'src/components/cropmarks.ts'), 'utf8');

test('decor: corner cuts are true clip-path chamfers driven by data-cut tokens', () => {
  assert.match(decor, /\[data-cut\]\s*\{[^}]*--cm-cut-size:\s*12px;/s);
  assert.match(decor, /clip-path:\s*polygon\(/);
  for (const corner of ['tl', 'tr', 'br', 'bl']) {
    assert.match(decor, new RegExp(`\\[data-cut~="${corner}"\\]`));
  }
  assert.match(decor, /\[data-cut~="all"\]/);
  assert.match(decor, /--_cm-cut-tl:\s*var\(--cm-cut-size\);/);
});

test('decor: hatch, bars and ticks inherit currentColor and stay square', () => {
  for (const selector of ['.cm-hatch', '.cm-bars', '.cm-ticks']) {
    assert.ok(decor.includes(selector), `missing ${selector}`);
  }
  assert.match(decor, /--cm-hatch-color:\s*currentColor;/);
  assert.match(decor, /--cm-bars-color:\s*currentColor;/);
  assert.match(decor, /--cm-ticks-color:\s*currentColor;/);
  assert.match(decor, /\.cm-bars\[data-orientation="horizontal"\]/);
  assert.match(decor, /\.cm-ticks\[data-orientation="vertical"\]/);
  assert.doesNotMatch(decor, /border-radius:\s*[1-9]/);
});

test('decor: forced colours use system colours for the motifs', () => {
  assert.match(decor, /@media \(forced-colors: active\)/);
  assert.match(decor, /--cm-hatch-color:\s*CanvasText;/);
  assert.match(decor, /--cm-bars-color:\s*CanvasText;/);
  assert.match(decor, /--cm-ticks-color:\s*CanvasText;/);
});

test('tile: cut attribute mirrors the decor corner-cut behaviour', () => {
  assert.match(tile, /cut:\s*\{\s*type:\s*String,\s*reflect:\s*true\s*\}/);
  assert.match(tile, /:host\(\[cut\]\)\s*\{[^}]*clip-path:\s*polygon\(/s);
  assert.match(tile, /:host\(\[cut~="tl"\]\)/);
  assert.match(tile, /:host\(\[cut~="all"\]\)/);
  assert.match(tile, /--cm-cut-size:\s*12px;/);
});

test('cropmarks: corners attribute selects a subset without changing defaults', () => {
  assert.match(cropmarks, /corners:\s*\{\s*type:\s*String,\s*reflect:\s*true\s*\}/);
  assert.match(cropmarks, /:host\(\[corners\]\)\s*\.mark\s*\{[^}]*display:\s*none;/s);
  assert.match(cropmarks, /:host\(\[corners~="tl"\]\)\s*\.mark--tl/);
  assert.match(cropmarks, /:host\(\[corners~="all"\]\)\s*\.mark/);
  assert.match(cropmarks, /:host\(\[disabled\]\)\s*\.mark\s*\{[^}]*display:\s*none;/s);
});
