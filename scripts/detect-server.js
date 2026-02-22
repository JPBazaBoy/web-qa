/**
 * detect-server.js — Detects running dev servers on common ports.
 * Used by visual-test and portuguese-check skills.
 */
const http = require('http');

const COMMON_PORTS = [3000, 3001, 5173, 8080, 4200, 8000];

/**
 * Check if a server is responding on a given port.
 * @param {number} port
 * @param {string} host
 * @param {number} timeout
 * @returns {Promise<boolean>}
 */
function checkPort(port, host = '127.0.0.1', timeout = 2000) {
  return new Promise((resolve) => {
    const req = http.get(`http://${host}:${port}/`, { timeout }, (res) => {
      res.resume();
      resolve(true);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

/**
 * Try to detect the dev server port from package.json scripts.
 * @param {string} projectRoot
 * @returns {number|null}
 */
function parsePortFromPackageJson(projectRoot) {
  try {
    const fs = require('fs');
    const path = require('path');

    // Check frontend package.json first
    const frontendPkgPath = path.join(projectRoot, 'packages', 'frontend', 'package.json');
    let pkg;
    if (fs.existsSync(frontendPkgPath)) {
      pkg = JSON.parse(fs.readFileSync(frontendPkgPath, 'utf-8'));
    } else {
      const rootPkgPath = path.join(projectRoot, 'package.json');
      if (fs.existsSync(rootPkgPath)) {
        pkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf-8'));
      }
    }

    if (!pkg || !pkg.scripts) return null;

    const devScript = pkg.scripts.dev || pkg.scripts.start || '';
    const portMatch = devScript.match(/(?:--port|PORT=|-p)\s*(\d+)/);
    if (portMatch) return parseInt(portMatch[1], 10);
  } catch {
    // Ignore parse errors
  }
  return null;
}

/**
 * Detect the running dev server.
 * @param {string} [projectRoot] — project root for package.json fallback
 * @returns {Promise<{url: string, port: number} | null>}
 */
async function detectServer(projectRoot) {
  // Check all common ports in parallel
  const results = await Promise.all(
    COMMON_PORTS.map(async (port) => ({
      port,
      alive: await checkPort(port),
    }))
  );

  const alive = results.find((r) => r.alive);
  if (alive) {
    return { url: `http://localhost:${alive.port}`, port: alive.port };
  }

  // Fallback: try port from package.json
  if (projectRoot) {
    const customPort = parsePortFromPackageJson(projectRoot);
    if (customPort && (await checkPort(customPort))) {
      return { url: `http://localhost:${customPort}`, port: customPort };
    }
  }

  return null;
}

module.exports = { detectServer, checkPort, COMMON_PORTS };
