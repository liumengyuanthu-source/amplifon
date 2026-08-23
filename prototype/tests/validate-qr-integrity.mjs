import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const qrPath = join(root, 'assets', 'demo-qr.svg');

assert.ok(existsSync(qrPath), 'complete demo QR SVG should exist');
const svg = readFileSync(qrPath, 'utf8');
const viewBox = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
assert.ok(viewBox, 'demo QR should expose a square viewBox');
assert.equal(viewBox[1], viewBox[2], 'demo QR viewBox should be square');

const modules = Array.from(svg.matchAll(/<rect class="qr-module" x="(\d+)" y="(\d+)" width="1" height="1"\/>/g))
  .map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
assert.ok(modules.length >= 280, `demo QR should contain a complete module matrix, got ${modules.length} dark modules`);

const minX = Math.min(...modules.map(({ x }) => x));
const minY = Math.min(...modules.map(({ y }) => y));
const maxX = Math.max(...modules.map(({ x }) => x));
const maxY = Math.max(...modules.map(({ y }) => y));
const size = Number(viewBox[1]);
assert.deepEqual(
  [minX, minY, size - 1 - maxX, size - 1 - maxY],
  [4, 4, 4, 4],
  'demo QR should preserve a four-module quiet zone on every edge',
);

const midX = Math.floor((minX + maxX) / 2);
const midY = Math.floor((minY + maxY) / 2);
for (const [label, x0, y0, x1, y1] of [
  ['top-left', minX, minY, midX, midY],
  ['top-right', midX + 1, minY, maxX, midY],
  ['bottom-left', minX, midY + 1, midX, maxY],
  ['bottom-right', midX + 1, midY + 1, maxX, maxY],
]) {
  const dark = modules.filter(({ x, y }) => x >= x0 && x <= x1 && y >= y0 && y <= y1).length;
  const total = (x1 - x0 + 1) * (y1 - y0 + 1);
  assert.ok(dark / total >= 0.28, `demo QR ${label} quadrant is visually incomplete`);
}

for (const file of ['code.html', 'r2.html']) {
  const html = readFileSync(join(root, 'screens', file), 'utf8');
  assert.match(html, /<img\b[^>]*data-demo-qr[^>]*src="\.\.\/assets\/demo-qr\.svg"/i, `${file} should render the complete demo QR asset`);
  assert.doesNotMatch(html, /class="[^"]*\bqr-mark\b/, `${file} must not cover the QR modules with an overlay`);
  assert.match(html, /object-fit:\s*contain/, `${file} should preserve the full square QR inside its frame`);
}

console.log(`PASS complete demo QR module matrix (${size}x${size}, ${modules.length} dark modules)`);
console.log('PASS member-code and referral-poster QR presentation');
