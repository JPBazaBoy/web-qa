# web-qa — Claude Code Plugin for Frontend QA

Automated visual testing, PT-BR text verification, and error detection for web applications. Built for Claude Code.

## Features

- **Visual Testing** (`/visual-test`): Playwright-based screenshots, ARIA snapshots, console/network error capture, layout overflow detection
- **Portuguese Check** (`/portuguese-check`): Missing accents, English leakage, placeholder text detection
- **Error Detector Agent**: Read-only comprehensive scan across all pages
- **Auto-Fixer Agent**: Detect → fix → re-test loop with up to 5 iterations
- **Hooks**: Auto-suggestions when editing frontend files

## Installation

### Local (this project only)

```bash
# From the project root:
cd web-qa/skills/visual-test && npm install
cd ../portuguese-check && npm install
```

Then run Claude Code with the plugin directory:

```bash
claude --plugin-dir ./web-qa
```

### Global (all projects)

```bash
# Install via Claude Code plugin marketplace:
/plugin install web-qa --scope user
```

## Quick Start

### 1. Start your dev server

```bash
npm run dev
```

### 2. Run a visual test

```
/visual-test                                    # Test root page
/visual-test --pages /login,/dashboard          # Multiple pages
/visual-test --aria-only                        # No screenshots (cheaper)
/visual-test --viewport 375x812                 # Mobile viewport
/visual-test --auth-cookie "cc_token=eyJ..."    # Authenticated pages
```

### 3. Check Portuguese text

```
/portuguese-check                              # Check root page
/portuguese-check --pages /login,/dashboard    # Multiple pages
/portuguese-check --strict                     # Include style suggestions
```

### 4. Run full scan

Ask Claude:
```
"Rode o error detector em todas as paginas do frontend"
```

### 5. Auto-fix issues

Ask Claude:
```
"Use o auto-fixer para corrigir os erros no /dashboard"
```

## Skills

### `/visual-test`

| Argument | Default | Description |
|----------|---------|-------------|
| `[url]` | auto-detect | Base URL of dev server |
| `--pages` | `/` | Comma-separated page paths |
| `--aria-only` | `false` | Skip screenshots |
| `--viewport` | `1280x720` | Viewport WIDTHxHEIGHT |
| `--auth-cookie` | none | Cookie string for auth |

**Output**: JSON report with consoleErrors, pageErrors, networkFailures, ariaSnapshot, screenshotPath, layoutCheck.

### `/portuguese-check`

| Argument | Default | Description |
|----------|---------|-------------|
| `[url]` | auto-detect | Base URL of dev server |
| `--pages` | `/` | Comma-separated page paths |
| `--strict` | `false` | Include style suggestions |
| `--auth-cookie` | none | Cookie string for auth |

**Output**: JSON report with issues by severity (error, warning, info).

## Agents

### Error Detector (read-only)
- 2-phase scan: ARIA quick scan, then deep scan on problem pages
- Categories: Critical, High, Medium, Low
- Does NOT modify files

### Auto-Fixer
- Fix loop: detect → triage → fix → re-test (up to 5 iterations)
- Fixes frontend AND backend issues
- Safety: max 5 fixes per iteration, never changes functionality

## Hooks

When editing frontend files (`.tsx`, `.ts`, `.css` in `packages/frontend/`), Claude will suggest running relevant checks. This is manual by default — Claude suggests but doesn't auto-run.

## Token Efficiency

| Operation | Approx. Tokens | Notes |
|-----------|----------------|-------|
| `/visual-test` 1 page ARIA-only | ~2,000 | Fork context |
| `/visual-test` 3 pages + screenshots | ~8,000 | Use sparingly |
| `/portuguese-check` 3 pages | ~3,000 | ARIA + patterns |
| Error detector full scan | ~8,000 | 15 turns |
| Auto-fixer 5 fixes | ~15,000 | 25 turns |

## Requirements

- Node.js 18+
- Playwright Chromium (auto-installed)
- A running dev server

## License

MIT
