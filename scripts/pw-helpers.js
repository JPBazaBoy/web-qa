/**
 * pw-helpers.js — Shared Playwright helpers for web-qa skills.
 */
const os = require('os');
const fs = require('fs');
const path = require('path');

const TMP_DIR = path.join(os.tmpdir(), 'web-qa');

/**
 * Ensure the temp directory exists for screenshots and artifacts.
 * @returns {string} path to tmp dir
 */
function ensureTmpDir() {
  if (!fs.existsSync(TMP_DIR)) {
    fs.mkdirSync(TMP_DIR, { recursive: true });
  }
  return TMP_DIR;
}

/**
 * Create a Playwright browser context configured for PT-BR.
 * @param {import('playwright').Browser} browser
 * @param {object} [options]
 * @param {string} [options.viewport] — "WIDTHxHEIGHT" e.g. "375x812"
 * @param {string} [options.authCookie] — cookie string e.g. "cc_token=eyJ..."
 * @param {string} [options.baseURL]
 * @returns {Promise<import('playwright').BrowserContext>}
 */
async function createContext(browser, options = {}) {
  const viewportParts = (options.viewport || '1280x720').split('x').map(Number);
  const contextOptions = {
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    viewport: { width: viewportParts[0], height: viewportParts[1] },
    ignoreHTTPSErrors: true,
  };

  if (options.baseURL) {
    contextOptions.baseURL = options.baseURL;
  }

  const context = await browser.newContext(contextOptions);

  // Set auth cookie if provided
  if (options.authCookie) {
    const cookies = options.authCookie.split(';').map((c) => {
      const [name, ...valueParts] = c.trim().split('=');
      const url = options.baseURL || 'http://localhost:3000';
      return {
        name: name.trim(),
        value: valueParts.join('=').trim(),
        url,
      };
    });
    await context.addCookies(cookies);
  }

  return context;
}

/**
 * Setup page listeners for console messages, errors, and network failures.
 * MUST be called BEFORE page.goto().
 * @param {import('playwright').Page} page
 * @returns {{ consoleErrors: string[], consoleWarnings: string[], pageErrors: string[], networkFailures: object[] }}
 */
function setupPageListeners(page) {
  const collected = {
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    networkFailures: [],
  };

  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error') {
      collected.consoleErrors.push(text);
    } else if (msg.type() === 'warning') {
      collected.consoleWarnings.push(text);
    }
  });

  page.on('pageerror', (err) => {
    collected.pageErrors.push(err.message || String(err));
  });

  page.on('requestfailed', (req) => {
    collected.networkFailures.push({
      url: req.url(),
      method: req.method(),
      failure: req.failure()?.errorText || 'unknown',
      resourceType: req.resourceType(),
    });
  });

  return collected;
}

/**
 * Sanitize a string for use as a filename.
 * @param {string} str
 * @returns {string}
 */
function safeFileName(str) {
  return str
    .replace(/^https?:\/\//, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, 100);
}

/**
 * Generate a timestamped screenshot filename.
 * @param {string} pagePath — e.g. "/dashboard"
 * @returns {string} full path
 */
function screenshotPath(pagePath) {
  const dir = ensureTmpDir();
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const name = safeFileName(pagePath || 'root');
  return path.join(dir, `${name}_${ts}.png`);
}

module.exports = {
  TMP_DIR,
  ensureTmpDir,
  createContext,
  setupPageListeners,
  safeFileName,
  screenshotPath,
};
