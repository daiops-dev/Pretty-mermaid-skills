// Check a rendered file right after writing it (DAIOps addition, see CHANGES.md).
//
// SKILL.md Validation asks for the output to be non-empty and valid (PNG opens, SVG begins with <svg, text
// has content). In DAIOps tests employees skipped that step even after reading it, so the scripts now do
// it and print one "Checked:" line, or exit with an error when the file is broken.

import { closeSync, openSync, readSync, statSync } from 'fs';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function head(path, length) {
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(length);
    return buf.subarray(0, readSync(fd, buf, 0, length, 0));
  } finally {
    closeSync(fd);
  }
}

/** Returns the "Checked: ..." line, or throws when the file is empty or not the given format. */
export function checkOutput(path, format) {
  const size = statSync(path).size;
  if (size === 0) throw new Error(`Output check failed: ${path} is empty.`);
  const start = head(path, 512);
  if (format === 'png') {
    if (!start.subarray(0, 8).equals(PNG_SIGNATURE) || start.toString('latin1', 12, 16) !== 'IHDR') {
      throw new Error(`Output check failed: ${path} is not a valid PNG.`);
    }
    return `Checked: ${path} is a valid PNG, ${start.readUInt32BE(16)}x${start.readUInt32BE(20)} px, ${size} bytes`;
  }
  if (format === 'svg') {
    if (!/^\s*(<\?xml[^>]*>\s*)?<svg\b/.test(start.toString('utf8'))) {
      throw new Error(`Output check failed: ${path} does not begin with <svg.`);
    }
    return `Checked: ${path} is an SVG, ${size} bytes`;
  }
  if (!start.toString('utf8').trim()) throw new Error(`Output check failed: ${path} has no visible content.`);
  return `Checked: ${path} has text content, ${size} bytes`;
}
