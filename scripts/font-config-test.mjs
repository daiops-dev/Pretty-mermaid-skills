// Tests for scripts/font-config.mjs (DAIOps addition, see CHANGES.md). Run by `npm test`.
import assert from 'assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { DEFAULT_FONT, loadFontConfig, resolveFont } from './font-config.mjs';

const root = mkdtempSync(join(tmpdir(), 'pm-font-'));
const cwd = join(root, 'work');
const home = join(root, 'home');
mkdirSync(cwd, { recursive: true });
mkdirSync(join(home, '.config', 'pretty-mermaid'), { recursive: true });
const env = { HOME: home };

// No file: the default
assert.deepEqual(loadFontConfig(env, cwd), { font: DEFAULT_FONT, fontDirs: [], source: null });
assert.equal(DEFAULT_FONT, 'Noto Sans KR');

// User config under ~/.config
const userFile = join(home, '.config', 'pretty-mermaid', 'config.json');
writeFileSync(userFile, JSON.stringify({ font: 'User Font' }));
assert.equal(loadFontConfig(env, cwd).font, 'User Font');

// .pretty-mermaid.json in the current directory wins over ~/.config, relative fontDirs resolve from cwd
const cwdFile = join(cwd, '.pretty-mermaid.json');
writeFileSync(cwdFile, JSON.stringify({ font: 'Work Font', fontDirs: ['fonts'] }));
assert.deepEqual(loadFontConfig(env, cwd), { font: 'Work Font', fontDirs: [join(cwd, 'fonts')], source: cwdFile });

// PRETTY_MERMAID_CONFIG wins over both
const envFile = join(root, 'env.json');
writeFileSync(envFile, JSON.stringify({ font: 'Env Font' }));
assert.equal(loadFontConfig({ ...env, PRETTY_MERMAID_CONFIG: envFile }, cwd).font, 'Env Font');

// A file without "font" keeps the default font but still adds fontDirs
writeFileSync(cwdFile, JSON.stringify({ fontDirs: ['/opt/fonts'] }));
assert.deepEqual(loadFontConfig(env, cwd), { font: DEFAULT_FONT, fontDirs: ['/opt/fonts'], source: cwdFile });

// --font wins over the setting file
writeFileSync(cwdFile, JSON.stringify({ font: 'Work Font' }));
assert.equal(resolveFont('Cli Font', env, cwd).font, 'Cli Font');
assert.equal(resolveFont(null, env, cwd).font, 'Work Font');

// Broken settings stop with the file path instead of silently using another font
writeFileSync(cwdFile, '{ font: ');
assert.throws(() => loadFontConfig(env, cwd), /not valid JSON/);
writeFileSync(cwdFile, JSON.stringify({ font: '' }));
assert.throws(() => loadFontConfig(env, cwd), /non-empty string/);
writeFileSync(cwdFile, JSON.stringify({ fontDirs: 'fonts' }));
assert.throws(() => loadFontConfig(env, cwd), /list of folder paths/);
writeFileSync(cwdFile, JSON.stringify(['Noto Sans KR']));
assert.throws(() => loadFontConfig(env, cwd), /JSON object/);

console.log('Font config tests passed.');
