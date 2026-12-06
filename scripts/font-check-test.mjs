// Tests for scripts/font-check.mjs (DAIOps addition, see CHANGES.md). Run by `npm test`.
import assert from 'assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { checkFont, installedFamilies, systemFontDirs } from './font-check.mjs';

// A folder with no fonts: every family is missing and the warning names the setting file
const empty = mkdtempSync(join(tmpdir(), 'pm-fontchk-'));
const missing = checkFont({ font: 'Nanum Gothic', fontDirs: [], source: '/w/.pretty-mermaid.json' }, [empty]);
assert.equal(missing.font, 'Nanum Gothic');
assert.equal(missing.line, 'Font: Nanum Gothic (setting /w/.pretty-mermaid.json)');
assert.match(missing.warning, /"Nanum Gothic" \(setting \/w\/\.pretty-mermaid\.json\) is not installed/);
assert.match(missing.warning, /Tell the user/);
assert.equal(checkFont({ font: 'X', fontDirs: [], source: null }, [empty]).line, 'Font: X (default, no setting file found)');
assert.equal(checkFont({ font: 'X', fontDirs: [], source: '/w/a.json', fromCli: true }, [empty]).line, 'Font: X (--font)');

// Copy one real font file from this machine, if there is one, and read its family back
const find = dir => {
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return null; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { const f = find(p); if (f) return f; }
    else if (/\.(ttf|otf)$/i.test(e.name)) return p;
  }
  return null;
};
const sample = systemFontDirs().map(find).find(Boolean);
if (sample) {
  const dir = join(empty, 'fonts');
  mkdirSync(dir);
  copyFileSync(sample, join(dir, 'sample' + sample.slice(-4)));
  const [family] = [...installedFamilies([dir])];
  assert.ok(family, `no family read from ${sample}`);
  const same = checkFont({ font: family.toUpperCase(), fontDirs: [dir] }, [dir]);
  assert.equal(same.font, family);
  assert.equal(same.warning, null);
  assert.equal(same.note, null);
  // A name that differs only in spaces uses the installed name ("Nanum Gothic" for "NanumGothic")
  const spaced = family.replace(/\s+/g, '').replace(/^(.)(.)/, '$1 $2');
  const near = checkFont({ font: spaced, fontDirs: [dir] }, [dir]);
  assert.equal(near.font, family);
  assert.equal(near.warning, null);
  assert.match(near.note, /is installed as/);
} else {
  console.log('No system font file found; skipped the installed-font case.');
}

console.log('Font check tests passed.');
