// Tests for scripts/font-check.mjs (DAIOps addition, see CHANGES.md). Run by `npm test`.
import assert from 'assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { installedFamilies, missingFontWarning, systemFontDirs } from './font-check.mjs';

// A folder with no fonts: every family is missing and the warning names the setting file
const empty = mkdtempSync(join(tmpdir(), 'pm-fontchk-'));
const warning = missingFontWarning({ font: 'Nanum Gothic', fontDirs: [], source: '/w/.pretty-mermaid.json' }, [empty]);
assert.match(warning, /"Nanum Gothic" \(set in \/w\/\.pretty-mermaid\.json\) is not installed/);
assert.match(warning, /Tell the user/);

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
  assert.equal(missingFontWarning({ font: family, fontDirs: [dir] }, [dir]), null);
  assert.equal(missingFontWarning({ font: family.toUpperCase(), fontDirs: [dir] }, [dir]), null);
} else {
  console.log('No system font file found; skipped the installed-font case.');
}

console.log('Font check tests passed.');
