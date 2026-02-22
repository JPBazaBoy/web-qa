#!/usr/bin/env node
/**
 * visual-test/run.js — Playwright-based visual testing for web-qa plugin.
 *
 * Captures ARIA snapshots, screenshots, console errors, network failures,
 * and layout overflow issues for each specified page.
 *
 * Output: JSON report to stdout.
 */
const path = require('path');
const { chromium } = require('playwright');
const { detectServer } = require('../../scripts/detect-server');
const {
  createContext,
  setupPageListeners,
  screenshotPath,
  ensureTmpDir,
} = require('../../scripts/pw-helpers');

// ── Git Bash path fix (MSYS converts /foo to C:/Program Files/Git/foo) ──
function fixGitBashPath(p) {
  const gitBashPrefix = /^[A-Za-z]:[\\/]Program Files[\\/]Git[\\/]/i;
  if (gitBashPrefix.test(p)) {
    return '/' + p.replace(gitBashPrefix, '');
  }
  return p;
}

// ── Argument parsing ──────────────────────────────────────────────────
function parseArgs(argv) {
  const args = {
    baseURL: null,
    pages: ['/'],
    ariaOnly: false,
    viewport: '1280x720',
    authCookie: null,
  };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--aria-only') {
      args.ariaOnly = true;
    } else if (arg === '--pages' && argv[i + 1]) {
      args.pages = argv[++i].split(',').map((p) => fixGitBashPath(p.trim()));
    } else if (arg === '--viewport' && argv[i + 1]) {
      args.viewport = argv[++i];
    } else if (arg === '--auth-cookie' && argv[i + 1]) {
      args.authCookie = argv[++i];
    } else if (!arg.startsWith('--')) {
      args.baseURL = arg;
    }
  }

  return args;
}

// ── Layout overflow detection ─────────────────────────────────────────
async function checkLayout(page) {
  return page.evaluate(() => {
    const viewportWidth = window.innerWidth;
    const hasOverflow = document.body.scrollWidth > viewportWidth;

    const overflowElements = [];
    if (hasOverflow) {
      const allElements = document.querySelectorAll('*');
      for (const el of allElements) {
        const rect = el.getBoundingClientRect();
        if (rect.right > viewportWidth + 2) {
          const tag = el.tagName.toLowerCase();
          const id = el.id ? `#${el.id}` : '';
          const cls = el.className && typeof el.className === 'string'
            ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
            : '';
          overflowElements.push(`${tag}${id}${cls}`);
          if (overflowElements.length >= 5) break;
        }
      }
    }

    return { hasOverflow, overflowElements };
  });
}

// ── ARIA snapshot capture ─────────────────────────────────────────────
async function captureAriaSnapshot(page) {
  try {
    const snapshot = await page.locator('body').ariaSnapshot();
    return snapshot;
  } catch (err) {
    return `[ARIA snapshot failed: ${err.message}]`;
  }
}

// ── Test a single page ────────────────────────────────────────────────
async function testPage(context, baseURL, pagePath, options) {
  const page = await context.newPage();
  const fullURL = new URL(pagePath, baseURL).href;

  // Setup listeners BEFORE navigation
  const collected = setupPageListeners(page);

  const result = {
    url: fullURL,
    path: pagePath,
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    networkFailures: [],
    ariaSnapshot: null,
    screenshotPath: null,
    layoutCheck: null,
    timestamp: new Date().toISOString(),
  };

  try {
    // Navigate with timeout
    await page.goto(fullURL, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });

    // Wait a bit for any late async renders
    await page.waitForTimeout(1000);

    // Capture ARIA snapshot
    result.ariaSnapshot = await captureAriaSnapshot(page);

    // Screenshot (unless aria-only)
    if (!options.ariaOnly) {
      const ssPath = screenshotPath(pagePath);
      await page.screenshot({ path: ssPath, fullPage: true });
      result.screenshotPath = ssPath;
    }

    // Layout check
    result.layoutCheck = await checkLayout(page);
  } catch (err) {
    result.pageErrors.push(`Navigation error: ${err.message}`);
  }

  // Collect all captured events
  result.consoleErrors = collected.consoleErrors;
  result.consoleWarnings = collected.consoleWarnings;
  result.pageErrors = [...result.pageErrors, ...collected.pageErrors];
  result.networkFailures = collected.networkFailures;

  await page.close();
  return result;
}

// ── Main ──────────────────────────────────────────────────────────────
async function main() {
  const args = parseArgs(process.argv);
  ensureTmpDir();

  // Detect or use provided server URL
  let baseURL = args.baseURL;
  if (!baseURL) {
    const projectRoot = path.resolve(__dirname, '..', '..', '..');
    const server = await detectServer(projectRoot);
    if (!server) {
      const report = {
        error: 'No dev server detected. Start your dev server first, or provide a URL as argument.',
        checkedPorts: [3000, 3001, 5173, 8080, 4200, 8000],
      };
      console.log(JSON.stringify(report, null, 2));
      process.exit(1);
    }
    baseURL = server.url;
  }

  // Launch browser
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch (err) {
    const report = {
      error: `Failed to launch browser: ${err.message}`,
      hint: 'Run: npx playwright install chromium',
    };
    console.log(JSON.stringify(report, null, 2));
    process.exit(1);
  }

  const context = await createContext(browser, {
    viewport: args.viewport,
    authCookie: args.authCookie,
    baseURL,
  });

  // Test each page
  const results = [];
  for (const pagePath of args.pages) {
    const result = await testPage(context, baseURL, pagePath, {
      ariaOnly: args.ariaOnly,
    });
    results.push(result);
  }

  await context.close();
  await browser.close();

  // Output report
  const report = {
    baseURL,
    viewport: args.viewport,
    ariaOnly: args.ariaOnly,
    pagesCount: results.length,
    timestamp: new Date().toISOString(),
    pages: results,
    summary: {
      totalConsoleErrors: results.reduce((s, r) => s + r.consoleErrors.length, 0),
      totalPageErrors: results.reduce((s, r) => s + r.pageErrors.length, 0),
      totalNetworkFailures: results.reduce((s, r) => s + r.networkFailures.length, 0),
      pagesWithOverflow: results.filter((r) => r.layoutCheck?.hasOverflow).length,
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }, null, 2));
  process.exit(1);
});
