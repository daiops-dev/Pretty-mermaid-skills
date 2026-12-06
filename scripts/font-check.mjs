// Warn when the chosen PNG font is not installed (DAIOps addition, see CHANGES.md).
//
// resvg draws text with another font, without an error, when the family is missing. Users were then told
// that a font was in use when it was not (2026-12-04 test: "Nanum Gothic" set, only Noto Sans KR installed).
// This reads the family names from the font files in the folders resvg searches on Linux and in
// `fontDirs`, the way resvg's font database does, so it needs no fontconfig tools.

import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from 'fs';
import { homedir } from 'os';
import { extname, join } from 'path';
import { DEFAULT_FONT } from './font-config.mjs';

const FONT_FILE = new Set(['.ttf', '.otf', '.ttc', '.otc']);

export function systemFontDirs(env = process.env) {
  const home = env.HOME || homedir();
  return ['/usr/share/fonts', '/usr/local/share/fonts', join(home, '.fonts'), join(home, '.local', 'share', 'fonts')];
}

function readAt(fd, offset, length) {
  const buf = Buffer.alloc(length);
  const n = readSync(fd, buf, 0, length, offset);
  return buf.subarray(0, n);
}

function utf16be(raw) {
  let text = '';
  for (let i = 0; i + 1 < raw.length; i += 2) text += String.fromCharCode(raw.readUInt16BE(i));
  return text;
}

// Family names (name IDs 1 and 16) of one sfnt face that starts at `offset`.
function faceFamilies(fd, offset) {
  const head = readAt(fd, offset, 12);
  if (head.length < 12) return [];
  const numTables = head.readUInt16BE(4);
  const dir = readAt(fd, offset + 12, numTables * 16);
  let nameOffset = -1;
  let nameLength = 0;
  for (let i = 0; i + 16 <= dir.length; i += 16) {
    if (dir.toString('latin1', i, i + 4) === 'name') {
      nameOffset = dir.readUInt32BE(i + 8);
      nameLength = dir.readUInt32BE(i + 12);
    }
  }
  if (nameOffset < 0) return [];
  const table = readAt(fd, nameOffset, nameLength);
  if (table.length < 6) return [];
  const count = table.readUInt16BE(2);
  const strings = table.readUInt16BE(4);
  const names = new Set();
  for (let i = 0; i < count; i++) {
    const at = 6 + i * 12;
    if (at + 12 > table.length) break;
    const platform = table.readUInt16BE(at);
    const nameId = table.readUInt16BE(at + 6);
    if (nameId !== 1 && nameId !== 16) continue;
    const start = strings + table.readUInt16BE(at + 10);
    const raw = table.subarray(start, start + table.readUInt16BE(at + 8));
    if (platform === 3 || platform === 0) names.add(utf16be(raw));
    else if (platform === 1) names.add(raw.toString('latin1'));
  }
  return [...names].filter(Boolean);
}

function fileFamilies(path) {
  let fd;
  try {
    fd = openSync(path, 'r');
    const head = readAt(fd, 0, 12);
    if (head.toString('latin1', 0, 4) !== 'ttcf') return faceFamilies(fd, 0);
    const faces = head.readUInt32BE(8);
    const offsets = readAt(fd, 12, faces * 4);
    const names = [];
    for (let i = 0; i + 4 <= offsets.length; i += 4) names.push(...faceFamilies(fd, offsets.readUInt32BE(i)));
    return names;
  } catch {
    return [];
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

/** Every family name found in font files under `dirs` (searched recursively). */
export function installedFamilies(dirs) {
  const families = new Set();
  const walk = dir => {
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry);
      let stat;
      try {
        stat = statSync(path);
      } catch {
        continue;
      }
      if (stat.isDirectory()) walk(path);
      else if (FONT_FILE.has(extname(entry).toLowerCase())) fileFamilies(path).forEach(f => families.add(f));
    }
  };
  dirs.filter(d => existsSync(d)).forEach(walk);
  return families;
}

/**
 * A warning when `fontConfig.font` is not in any font file resvg will see, else null.
 * `dirs` defaults to the system folders plus `fontConfig.fontDirs`.
 */
export function missingFontWarning(fontConfig, dirs = [...systemFontDirs(), ...(fontConfig.fontDirs || [])]) {
  const families = installedFamilies(dirs);
  const has = name => [...families].some(f => f.toLowerCase() === name.toLowerCase());
  if (!fontConfig.font || has(fontConfig.font)) return null;
  const used = has(DEFAULT_FONT) ? `another font, probably ${DEFAULT_FONT}` : 'another font';
  const where = fontConfig.source ? ` (set in ${fontConfig.source})` : '';
  return (
    `Warning: font "${fontConfig.font}"${where} is not installed, so the PNG was drawn with ${used}. ` +
    'Tell the user the requested font was not used. To use it, put its font files in a folder listed in ' +
    '"fontDirs", or choose an installed family.'
  );
}
