# Changes from Pretty-mermaid-skills

Based on [imxv/Pretty-mermaid-skills](https://github.com/imxv/Pretty-mermaid-skills) commit `e234ab7`.
The original scripts run `npm install` in the skill folder the first time a dependency is missing.
A DAIOps employee workspace may have no internet when it renders, so this copy loads the dependencies
from a folder that DAIOps installs when the employee is hired.

## Added

| Path | Why |
|---|---|
| `daiops.yaml` | DAIOps installs `beautiful-mermaid@1.1.3` and `@resvg/resvg-js@2.6.2` into `/opt/pretty-mermaid`, and two pinned Noto Sans KR files (OFL) into `/usr/local/share/fonts/noto-sans-kr` for Korean labels in PNG. `materials` lists every download so on-premises installs with no internet can use a local store (2026-11-03) |
| `scripts/font-config.mjs` | Default font Noto Sans KR and the user's font setting file (`PRETTY_MERMAID_CONFIG`, `.pretty-mermaid.json`, `~/.config/pretty-mermaid/config.json`), in the manner of mermaid-cli `--configFile`. The upstream default Inter is not in the workspace, so PNG text fell back to an unknown system font (2026-12-02) |
| `scripts/output-check.mjs`, `scripts/output-check-test.mjs`, `scripts/render.mjs`, `scripts/batch.mjs` (check) | Every written file is checked (non-empty; PNG header and size; SVG begins with `<svg`; text has content) and a `Checked:` line is printed, or the script exits with `Output check failed`. SKILL.md Validation 1-2 now relies on that line. Employees skipped the separate check twice even with stronger wording (2026-12-07 DAIOps test) |
| `SKILL.md` (XY chart, validation) | A bar chart uses `bar`, a line chart `line`; validation checks the output file with a separate command for every render, also for setting requests. In the 2026-12-06 DAIOps test employees drew a requested bar chart as a line chart in 2 of 3 runs and skipped the file check when the request also changed the font |
| `scripts/font-config.mjs` (lookup), `scripts/font-check.mjs` (names) | The setting file is also found from the input file's folder upward, and from the current folder upward, like Prettier and ESLint; relative `fontDirs` are read from the file's folder. Employees ran the scripts from the skill folder with the setting in `/workspace`, so the setting was never read. A font name that differs only in spaces or case from an installed family is matched to it (the workspace has "NanumGothic", employees wrote "Nanum Gothic"). PNG renders print `Font: <name> (<source>)` (2026-12-06 DAIOps test) |
| `scripts/font-check.mjs`, `scripts/font-check-test.mjs` | PNG renders print a warning when the chosen font is not in any font file resvg searches (system folders and `fontDirs`). resvg falls back to another font without an error, and employees told users a missing font was in use (2026-12-04 DAIOps test). Reads family names from the font files, so no fontconfig tools are needed (2026-12-04) |
| `scripts/font-config-test.mjs` | Tests for the font setting order and errors, run by `npm test` (2026-12-02) |
| `scripts/deps.mjs` | Loads the two packages from `PRETTY_MERMAID_MODULES`, `<skill-root>/node_modules` or `/opt/pretty-mermaid/node_modules`, and stops with a message if none has them |
| `NOTICE` and this file | |

## Modified

| File | Change |
|---|---|
| `scripts/render.mjs`, `scripts/batch.mjs`, `scripts/themes.mjs` | Use `deps.mjs` instead of the first-run `npm install` |
| `scripts/png.mjs` | Loads `@resvg/resvg-js` through `deps.mjs`. Takes the font setting: the font becomes resvg's default family, `fontDirs` are searched next to the system fonts (2026-12-02) |
| `scripts/render.mjs`, `scripts/batch.mjs` (font) | `--font` defaults to the font setting instead of Inter (2026-12-02). PNG output prints the missing-font warning (2026-12-04) |
| `SKILL.md` | Troubleshooting: no automatic install; where the packages are looked for; CJK labels. Font section: default and how to change it (2026-12-02) |
| `.github/workflows/ci.yml` | Also runs on the `daiops` branch |
| `package.json` | `npm test` also runs `font-config-test.mjs` (2026-12-02) and `font-check-test.mjs` (2026-12-04) and `output-check-test.mjs` (2026-12-07) |
| `README.md` | A short header pointing to the original repository, the license, and this file |

The development scripts (`smoke-test.mjs`, `validate-docs.mjs`, `generate-theme-gallery.mjs`) are unchanged and still
expect `npm ci` in the repository.
