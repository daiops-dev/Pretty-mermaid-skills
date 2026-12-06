// Tests for scripts/output-check.mjs (DAIOps addition, see CHANGES.md). Run by `npm test`.
import assert from 'assert/strict';
import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { checkOutput } from './output-check.mjs';

const dir = mkdtempSync(join(tmpdir(), 'pm-out-'));
const file = (name, data) => { const p = join(dir, name); writeFileSync(p, data); return p; };

// A minimal PNG header: signature, IHDR length and type, 3x2 px
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]),
  Buffer.from('IHDR', 'latin1'),
  Buffer.from([0, 0, 0, 3, 0, 0, 0, 2]),
]);
assert.match(checkOutput(file('a.png', png), 'png'), /^Checked: .*a\.png is a valid PNG, 3x2 px, 24 bytes$/);
assert.throws(() => checkOutput(file('b.png', '<svg/>'), 'png'), /not a valid PNG/);
assert.throws(() => checkOutput(file('c.png', ''), 'png'), /is empty/);

assert.match(checkOutput(file('a.svg', '<?xml version="1.0"?>\n<svg xmlns="x"></svg>'), 'svg'), /is an SVG/);
assert.throws(() => checkOutput(file('b.svg', '<html></html>'), 'svg'), /does not begin with <svg/);

assert.match(checkOutput(file('a.txt', '+--+\n|A |\n+--+\n'), 'ascii'), /has text content/);
assert.throws(() => checkOutput(file('b.txt', '  \n'), 'ascii'), /no visible content/);

console.log('Output check tests passed.');
