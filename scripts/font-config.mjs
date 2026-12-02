// Default font and the user's font setting (DAIOps addition, see CHANGES.md).
//
// The upstream default font is Inter, which the DAIOps workspace does not have, so PNG text fell back
// to whatever font the system had. DAIOps installs two pinned Noto Sans KR files and uses that family
// by default. Users change it without editing this skill: a font passed with --font wins, then a
// config file, then the default. Like mermaid-cli's --configFile, the file is plain JSON:
//
//   { "font": "Nanum Gothic", "fontDirs": ["/workspace/fonts"] }
//
// `font` is the family name used in SVG and PNG. `fontDirs` are extra folders with font files for PNG
// (the system font folders are always searched). The first file found is used:
//   1. the path in PRETTY_MERMAID_CONFIG
//   2. .pretty-mermaid.json in the current directory
//   3. $XDG_CONFIG_HOME/pretty-mermaid/config.json (default ~/.config/pretty-mermaid/config.json)

import { existsSync, readFileSync } from 'fs';
import { homedir } from 'os';
import { join, resolve } from 'path';

export const DEFAULT_FONT = 'Noto Sans KR';

export function fontConfigPaths(env = process.env, cwd = process.cwd()) {
  const configHome = env.XDG_CONFIG_HOME || join(env.HOME || homedir(), '.config');
  return [
    ...(env.PRETTY_MERMAID_CONFIG ? [resolve(cwd, env.PRETTY_MERMAID_CONFIG)] : []),
    join(cwd, '.pretty-mermaid.json'),
    join(configHome, 'pretty-mermaid', 'config.json'),
  ];
}

export function loadFontConfig(env = process.env, cwd = process.cwd()) {
  for (const path of fontConfigPaths(env, cwd)) {
    if (!existsSync(path)) continue;
    let data;
    try {
      data = JSON.parse(readFileSync(path, 'utf8'));
    } catch (err) {
      throw new Error(`Font config ${path} is not valid JSON: ${err.message}`);
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error(`Font config ${path} must be a JSON object like {"font": "Noto Sans KR"}.`);
    }
    if (data.font !== undefined && (typeof data.font !== 'string' || data.font.trim() === '')) {
      throw new Error(`Font config ${path}: "font" must be a non-empty string.`);
    }
    if (data.fontDirs !== undefined && (!Array.isArray(data.fontDirs) || data.fontDirs.some(d => typeof d !== 'string'))) {
      throw new Error(`Font config ${path}: "fontDirs" must be a list of folder paths.`);
    }
    return {
      font: data.font ? data.font.trim() : DEFAULT_FONT,
      fontDirs: (data.fontDirs || []).map(d => resolve(cwd, d)),
      source: path,
    };
  }
  return { font: DEFAULT_FONT, fontDirs: [], source: null };
}

/** The font for this run: --font first, then the config file, then the default. */
export function resolveFont(cliFont, env = process.env, cwd = process.cwd()) {
  const config = loadFontConfig(env, cwd);
  return { ...config, font: cliFont || config.font };
}
