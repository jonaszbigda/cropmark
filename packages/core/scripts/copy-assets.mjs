import { cp, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

await mkdir(resolve(root, 'dist'), { recursive: true });

for (const file of ['tokens.css', 'layout.css', 'decor.css']) {
  await cp(resolve(root, 'src', file), resolve(root, 'dist', file));
}

await cp(resolve(root, 'src', 'fonts'), resolve(root, 'dist', 'fonts'), { recursive: true });

await cp(resolve(root, '../../README.md'), resolve(root, 'README.md')).catch(() => {});
await cp(resolve(root, '../../LICENSE'), resolve(root, 'LICENSE')).catch(() => {});
