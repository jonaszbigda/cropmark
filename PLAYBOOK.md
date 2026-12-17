# Release playbook

Checklist for every Cropmark release. Keep this list boring and complete.

## 1. Scope and versions

- Update the version in `packages/core/package.json` and `apps/site/package.json`.
- Update `package-lock.json` workspace versions (or refresh the lockfile carefully).
- Update the version in `apps/site/src/components/SiteHeader.astro`, the landing hero kicker in
  `apps/site/src/pages/index.astro`, the docs guide section label in `apps/site/src/pages/docs/index.astro`, and the
  README headings.

## 2. Update parts, docs and copy

- Add or change components in `packages/core/src/components/` and export each entry in `packages/core/package.json`.
- Update `packages/core/test/package.test.mjs`, `packages/core/test/tokens.test.mjs` and `scripts/treeshake-check.mjs`.
- Add docs metadata in `apps/site/src/data/components.ts`, a demo in `apps/site/src/components/demos/`, and wire it into
  `ComponentDemo.astro` and `apps/site/src/pages/docs/components/[slug].astro`.
- Update category counts and copy in `apps/site/src/pages/docs/components/index.astro` and `apps/site/src/pages/docs/index.astro`.
- Adopt new components in the landing page, playground and/or festival showcase where it makes sense.
- Update `README.md`: repo table, parts table, component count, the current-release npm line/version, the `Not in x.y`
  line, token/edge notes and bundle numbers from `npm run test:treeshake`.

## 3. Refresh README screenshots (every release)

This step is mandatory before tagging or publishing.

```bash
npm run build
npm run readme:screenshots
```

- The script writes `apps/site/public/readme/hero.png` and `apps/site/public/readme/live-parts.png`.
- Open both PNGs and check the top of `README.md` to make sure nothing is clipped, stale or showing old copy/version
  numbers.
- Commit the updated PNGs with the release.
- If Chromium is not installed for Playwright, set `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome` when running the script.
- `README.md` embeds the images with absolute `https://cropmark.dev/readme/...` URLs so the copied npm README also renders
  them.

## 4. Verify

```bash
npm run check
npm test
npm run test:e2e
```

- If Playwright's browser is not installed, run `npx playwright install chromium` or set `PLAYWRIGHT_CHROMIUM_PATH`.
- Confirm the tree-shaking check passes for every new component entry.

## 5. Publish

- Commit the release changes and push to `main`.
- Create and publish a GitHub release/tag (for example `vX.Y.Z`).
- `.github/workflows/publish.yml` publishes the package from a published GitHub release using npm Trusted Publishing
  (GitHub OIDC); no `NPM_TOKEN` secret is required.
- After publishing, check the npm package page and the deployed site so the new README images, counts and docs pages are
  live.
