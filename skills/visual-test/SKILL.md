---
name: visual-test
context: fork
model: sonnet
user-invocable: true
disable-model-invocation: false
---

# Visual Test — Automated Frontend QA

This skill runs Playwright-based visual tests against a running dev server. It captures:
- **ARIA snapshots** (~2-5KB, token-efficient accessibility tree)
- **Screenshots** (PNG files saved to temp dir)
- **Console errors and warnings**
- **Page errors** (uncaught exceptions)
- **Network failures** (failed requests, 500s, CORS issues)
- **Layout issues** (horizontal overflow detection)

## Usage

```
/visual-test                                    # Test root page
/visual-test --pages /login,/dashboard          # Multiple pages
/visual-test --aria-only                        # No screenshots (cheaper)
/visual-test --viewport 375x812                 # Mobile viewport
/visual-test --auth-cookie "cc_token=eyJ..."    # Authenticated pages
```

## Arguments

| Argument | Default | Description |
|----------|---------|-------------|
| `[url]` | auto-detect | Base URL of dev server |
| `--pages` | `/` | Comma-separated list of page paths |
| `--aria-only` | `false` | Skip screenshots, only ARIA snapshots |
| `--viewport` | `1280x720` | Viewport size as WIDTHxHEIGHT |
| `--auth-cookie` | none | Cookie string for authenticated pages |

## How to interpret the report

The skill outputs a JSON report for each page with these fields:

- **`url`**: The full URL tested
- **`consoleErrors`**: Array of console.error messages — look for runtime exceptions, failed API calls
- **`consoleWarnings`**: Array of console.warn messages — usually non-critical
- **`pageErrors`**: Array of uncaught JS exceptions — these are bugs that need fixing
- **`networkFailures`**: Array of failed network requests with URL, method, failure reason
  - `net::ERR_CONNECTION_REFUSED` → backend not running
  - `500 Internal Server Error` → backend bug
  - `404 Not Found` → missing endpoint
  - CORS errors → Express CORS config issue
- **`ariaSnapshot`**: ARIA tree of the page — check for missing labels, broken structure, empty states
- **`screenshotPath`**: Path to PNG screenshot (use Read tool to view) — absent if `--aria-only`
- **`layoutCheck`**: `{ hasOverflow: boolean, overflowElements: string[] }` — horizontal scroll issues

## Priority for fixing issues

1. **Critical**: `pageErrors`, `networkFailures` with 500/connection refused
2. **High**: `consoleErrors` indicating missing data or broken state
3. **Medium**: `layoutCheck.hasOverflow`, missing ARIA labels
4. **Low**: `consoleWarnings`, minor layout issues

## Requirements

- A running dev server (auto-detected on ports 3000, 3001, 5173, 8080)
- Playwright Chromium (auto-installed via postinstall)

See [API_REFERENCE.md](./API_REFERENCE.md) for full JSON schema and detailed documentation.
