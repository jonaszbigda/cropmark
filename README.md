# CROPMARK

**UI components with hard edges.** Square corners, flat colour blocks, tight gutters, oversized type, zero shadows. Built as framework-agnostic web components so the whole design language travels with each element.

Cropmark is a small UI library ([`cropmark` on npm](https://www.npmjs.com/package/cropmark)) and a documentation / playground site built with the library itself. The name comes from the printer's crop mark: the mark that shows exactly where the edge is cut.

[![npm version](https://img.shields.io/npm/v/cropmark.svg)](https://www.npmjs.com/package/cropmark)

**Current release: [cropmark v1.1.0](https://www.npmjs.com/package/cropmark)** · [Documentation](https://cropmark.dev/docs) · [Playground](https://cropmark.dev/playground)

![Cropmark landing page — UI components with hard edges](https://cropmark.dev/readme/hero.png)

![Cropmark live components grid](https://cropmark.dev/readme/live-parts.png)

```
0px corner radius   4px gutters   2 typefaces   0 outlines by default   1 accent at a time
```

## What's in the repo

| Path | What it is |
|---|---|
| `packages/core` | The `cropmark` npm package: tokens, fonts, 45 components, icon set, TypeScript declarations |
| `apps/site` | The Astro site: landing page, documentation, live playground, and the Broadside Festival programme showcase |
| `scripts/treeshake-check.mjs` | Builds one component import at a time and fails if another `cm-*` tag leaks into the output |
| `PLAYBOOK.md` | Release checklist, including regenerating the README screenshots before every release |
| `tests` | Playwright end-to-end and accessibility tests |

## Quick start

```bash
npm install cropmark
```

```js
import 'cropmark/tokens.css';
import 'cropmark/tile';
import 'cropmark/stat';
import 'cropmark/button';
```

```html
<cm-tile tone="grass">
  <cm-stat value="48" label="shows on the bill" size="xl"></cm-stat>
  <cm-button variant="solid">See line-up</cm-button>
</cm-tile>
```

Fonts are bundled in `tokens.css`: Archivo Variable (100–900) and IBM Plex Mono (400/500/600) ship as WOFF2 in Latin and Latin Extended subsets under the SIL Open Font License 1.1, with system fallbacks. There are no external font requests and no separate font setup. Override `--cm-font-sans` and `--cm-font-mono` to use your own typefaces; the bundled `@font-face` rules then stay unused. License files live in `dist/fonts/`.

### The parts (v1.1.0)

| Group | Components |
|---|---|
| Surface | `tile`, `divider` |
| Actions | `button`, `split-button`, `segmented` |
| Display | `avatar`, `badge`, `chip`, `code-block`, `kbd`, `stat`, `progress`, `sparkline`, `bar-chart`, `heatmap`, `stacked-bar`, `table` |
| Feedback | `callout`, `skeleton`, `spinner`, `empty` |
| Forms | `input`, `number-input`, `checkbox`, `switch`, `select`, `combobox`, `tag-input`, `radio-group`, `textarea`, `file-upload`, `slider`, `date-picker`, `time-picker`, `date-range` |
| Navigation | `breadcrumbs`, `tabs`, `accordion`, `menu`, `pagination` |
| Overlays | `dialog`, `drawer`, `popover`, `tooltip`, `toast` |

Each one is a separate export: `cropmark/tile`, `cropmark/button`, `cropmark/dialog`, etc. Importing an entry registers its element (`cropmark/date-picker` registers both `cm-date-picker` and `cm-calendar`; `cropmark/date-range` registers both `cm-date-range` and `cm-calendar` without pulling in `cm-date-picker`; `cropmark/radio-group` registers both radio elements; `cropmark/breadcrumbs` registers both breadcrumb elements). There is no umbrella import that pulls in all forty-five. `cropmark/icons` exports the icon path data; `cropmark/cropmarks` is an opt-in helper that draws corner crop marks inside any block. Nothing in the library carries crop marks by default.

**Why npm imports instead of copy-in?** shadcn's copy-in model gives you ownership, but it ties source to a framework and turns every upstream fix into manual patching. Cropmark is package-first: each component is still small, readable TypeScript under MIT, but bug fixes ship as version bumps, upgrades stay boring, and unused components never enter your bundle. Theme through CSS custom properties; reach internals through documented `::part` hooks.

Not in 1.1: a React wrapper package or canvas/WebGL chart engines. Charts ship as small, flat HTML/SVG parts — `cm-sparkline`, `cm-bar-chart`, `cm-heatmap` and `cm-stacked-bar`. Date pickers, time pickers and linked date ranges ship as `cm-date-picker`, `cm-time-picker` and `cm-date-range`; uploads ship as `cm-file-upload`. New in 1.1: `cropmark/decor.css` adds opt-in corner cuts, hatch, colour bars and registration ticks; `<cm-tile>` gains `cut`, and `<cm-cropmarks>` accepts a `corners` list. New in 1.0: `cm-tag-input` is a form-associated multi-select and free tag field; `cm-time-picker` offers a 24-hour `HH:MM` listbox with min, max and minute steps; `cm-code-block` adds a flat monospaced source panel with optional line numbers and copy. The 1.0 hardening pass also adds CI, RTL and forced-colours support, state-level accessibility sweeps, SSR-safe import tests, documentation parity checks and a tree-shaking check covering every export.

### Charts, flat

```html
<cm-bar-chart id="shows" label="Shows by stage" orientation="horizontal"></cm-bar-chart>

<script type="module">
  document.querySelector('#shows').data = [
    { label: 'Main Stage', value: 18, tone: 'cobalt' },
    { label: 'Harbour', value: 12, tone: 'grass' },
    { label: 'Chapel', value: 9, tone: 'sun' },
  ];
</script>
```

Sparkline, bar chart, heatmap and stacked bar are HTML/SVG parts with no canvas and no chart runtime. They keep square corners, use the tone palette, and expose their labels and values through visually hidden lists or tables. The Broadside Festival showcase uses all four: shows by stage, ticket mix, a stage-activity heatmap and a ticket-sales sparkline. It also brings in the visitor accordion, the time picker and tag input in the late-addition drawer, an embed code block and a tooltip, alongside the form and overlay parts. Between the landing page and the showcase, every one of the forty-five components appears in live use. The landing grid now stays on a paper and quiet base with one sun crop-mark tile, so colour comes from the components — statuses, charts, callout and accent — rather than from a different tone on every tile.

## Design system in one minute

- **Tone contexts.** `tone="grass"` on a `<cm-tile>` (or `data-tone="grass"` on any container) sets a flat colour context. Components inside adapt: solid buttons and split buttons invert the context, outlines use current text colour, inputs, number inputs, comboboxes, tag inputs and file uploads sit on transparent fills, selects open their listbox in the current tone, comboboxes filter in the current tone, date pickers, time pickers, date ranges and calendars sit on the current tone, avatars use the tone quiet surface, callouts, code blocks and skeletons sit on the tone quiet surface, dividers, keyboard hints, sparklines and heatmaps inherit the tone, chart tracks and stacked bars sit on the tone quiet surface, tables, pagination, breadcrumbs and sliders inherit the tone, popovers and menus pop over in the current tone, drawers inherit it too, selected segments invert the strong pair, and chips, spinners and empty states sit on their matching surfaces.
- **Palette.** `ink`, `paper`, `grass`, `cobalt`, `sky`, `sun`, `clay`, `plum`. Every tone defines `bg`, `fg`, `muted`, `quiet`, `quiet-fg`, `strong`, `strong-fg`, and `focus`. Text pairings are contrast-checked (4.5:1) in unit tests.
- **Zero radius, few edges.** No radius tokens, no gradients by default, no blur, no decorative shadows. Outlines are off by default: `--cm-edge` stays `0px` for tiles and toasts unless you opt in (globally or per surface). The dialog top rule (`--cm-dialog-edge`, 6px), open accordion rule (`--cm-accordion-edge`, 3px), menu and select/combobox panel frames (`--cm-menu-edge`, `--cm-select-edge`, 2px), popover, date picker and date range panels (`--cm-popover-edge`, 2px), drawer side rule (`--cm-drawer-edge`, 4px), callout left rule (`--cm-callout-edge`, 4px), table top/header rules (`--cm-table-edge`, 2px), divider rule (`--cm-divider-edge`, 2px) and code block frame (`--cm-code-block-edge`, 2px) are independent tokens, each removable. Focus rings, form-field borders and outline button/badge variants are functional and always stay. Depth comes from colour and contrast.
- **Crop marks are opt-in and inset.** Nothing wears corner crop marks by default. Wrap any block in `<cm-cropmarks>` when a composition calls for them; the marks sit inside the block's bounds so gutters stay aligned. Add `corners="tl br"` to show a subset. Tune size, weight, inset and colour with `--cm-cropmark-*` variables.
- **Prepress decor is a separate opt-in sheet.** `cropmark/decor.css` adds flat print-production accents — true corner cuts (`data-cut`, and `cut` on `<cm-tile>`), `.cm-hatch` diagonal blocks, `.cm-bars` colour bars and `.cm-ticks` registration rules. They inherit `currentColor`, keep their motifs visible in forced colours and are purely decorative (mark ornaments `aria-hidden="true"`). Cuts use `clip-path`, so apply them to leaf surfaces with content clearance rather than containers holding overlays.
- **Progress is one line.** `<cm-progress>` is a single 6px track and fill, with no segments or pill ends.
- **Charts are flat too.** `cm-sparkline`, `cm-bar-chart`, `cm-heatmap` and `cm-stacked-bar` draw with HTML and SVG, not canvas. Bars and segments are square colour blocks on the tone quiet surface; numeric values are mirrored in hidden lists or tables for assistive tech.
- **Custom colours are first-class.** Rebrand the semantic accent with `--cm-action`, `--cm-action-fg` and `--cm-action-hover`. Use `tone="custom"` with `--cm-custom-bg` / `--cm-custom-fg` (plus optional quiet, strong, muted and focus tokens) for one-off colour blocks.
- **Gradients are native, opt-in, and everywhere they make sense.** Set `--cm-gradient` to any CSS gradient on a tile, filled button, split button panel/triggers, solid badge, solid callout, dialog, drawer, menu, popover, select/combobox/tag-input/date picker/time picker/date range panel, calendar, code block, bar chart bars, avatar, skeleton, quiet keyboard hint, toast or progress fill; it paints over the flat tone colour, which remains as fallback and hover tint. Built-in tones reset the gradient so a base-surface gradient never bleeds into toned tiles unless you set it there. For text, add `gradient` to `<cm-stat>` or the `cm-gradient-text` class to any element, with a safe flat fallback. The playground has custom accent + gradient controls; `/docs#custom-colors` shows surfaces and text.
- **Flat by default.** Buttons, menu triggers and the site’s filter controls default to fill-only treatments. The `outline` button / menu / badge variants remain available and appear in the component specimens when you want a bordered control.
- **Type does the work.** Archivo Variable (bundled, 100–900) handles display, interface, navigation, labels, metadata and tables. IBM Plex Mono (bundled, 400/500/600) is kept strictly for code: pre blocks, inline code and tag names. Large display type uses tight tracking. Both ship from `tokens.css`; override `--cm-font-sans` / `--cm-font-mono` for your own fonts.
- **Motion is a switch.** 90–150ms, tiny translations and colour changes, no springs. `prefers-reduced-motion` zeroes durations and removes transforms.
- **Theme switch.** `[data-theme="dark"]` flips the base tone from paper to ink. Tones set explicitly stay explicit.
- **RTL and forced colours.** Controls use logical properties, switches and drawers mirror under `dir="rtl"`, and `forced-colors: active` keeps surfaces framed and selected states visible with system colours.

The full token contract, framework notes, tree-shaking numbers, and accessibility notes live in the site documentation at `/docs`.

## Development

Requires Node 22.23+ for Astro 7 (built on Node 26 here) and npm workspaces.

```bash
npm install
npm run build        # builds packages/core (tsc) then apps/site (astro build)
npm run dev          # builds core, starts the docs site dev server
npm run preview      # serves apps/site/dist at http://127.0.0.1:4321
npm run check        # type-checks packages/core and runs astro check on the site
npm run test         # core unit tests + tree-shaking check
npm run test:e2e     # Playwright tests; it serves apps/site/dist with scripts/serve-dist.mjs automatically
npm run readme:screenshots  # regenerates apps/site/public/readme/*.png from the build (run after build)
```

The site is static output in `apps/site/dist`. `npm run preview -w cropmark-site -- --host 127.0.0.1 --port 4321` serves the production build.

### Notes for maintainers

- **Astro 7 + Lit SSR.** `@astrojs/lit@4.3.0` expects an older `@lit-labs/ssr`; the root `package.json` overrides it to `3.2.2`. Astro 7 also does not emit the integration's before-hydration script for raw custom-element tags, so the layout imports `@astrojs/lit/hydration-support.js` explicitly and releases `defer-hydration` attributes after the page parses. All public reactive properties reflect to attributes so raw tags retain their values through SSR. If you upgrade Astro or `@astrojs/lit`, revisit those three pieces first.
- **Playwright browser.** Tests expect Chromium installed via `npx playwright install chromium`. To reuse an existing Chromium binary, set `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome`.
- **CI.** `.github/workflows/ci.yml` runs `npm run check`, `npm run build`, `npm test` and the Playwright suite on pushes to `main` and on pull requests.
- **Bundle numbers.** `npm run test:treeshake` reports minified + gzip sizes. Current numbers: tile 6.5 kB, badge 6.2 kB, button 7.3 kB, toast 8.7 kB, menu 9.4 kB, select 10.5 kB, radio-group 9.1 kB, textarea 8.2 kB, callout 7.7 kB, table 9.5 kB, pagination 8.0 kB, breadcrumbs 6.4 kB, slider 8.5 kB, combobox 10.9 kB, tag-input 11.4 kB, date-picker 12.2 kB, time-picker 10.7 kB, popover 8.7 kB, drawer 8.7 kB, avatar 6.5 kB, number-input 9.2 kB, file-upload 9.8 kB, date-range 12.8 kB, skeleton 6.3 kB, divider 6.3 kB, split-button 9.6 kB, kbd 6.1 kB, code-block 8.5 kB, sparkline 6.6 kB, bar-chart 7.6 kB, heatmap 6.7 kB, stacked-bar 6.9 kB, segmented 7.9 kB, chip 7.8 kB, spinner 6.3 kB, empty 7.5 kB, stat 6.4 kB, progress 6.3 kB, input 8.3 kB, checkbox 7.9 kB, switch 6.9 kB, tabs 7.4 kB, accordion 8.3 kB, dialog 8.4 kB, tooltip 7.3 kB, cropmarks helper 6.1 kB; `tokens.css` 2.6 kB; `decor.css` 1.3 kB gzip (optional); bundled font files 155 kB total (Latin + Latin Extended WOFF2 subsets, requested on demand); `layout.css` 0.4 kB.
- **README screenshots.** Run `npm run build && npm run readme:screenshots` before every release to refresh `apps/site/public/readme/hero.png` and `apps/site/public/readme/live-parts.png`. The images are referenced from the README with absolute `https://cropmark.dev/readme/...` URLs so the copied npm README renders them too. The full pre-release checklist lives in `PLAYBOOK.md`.
- **Domain.** The site is configured for `https://cropmark.dev` (`site` in `astro.config.mjs`, per-page canonical URLs, and `apps/site/public/CNAME` for GitHub Pages).

## License

Code is MIT licensed (see `LICENSE`). Archivo and IBM Plex Mono are bundled under the SIL Open Font License 1.1; license files ship in `dist/fonts/`.
