#!/usr/bin/env node
/**
 * portuguese-check/run.js — PT-BR text verification for web-qa plugin.
 *
 * Extracts text from web pages via ARIA snapshot + innerText,
 * then runs pattern matching against PT-BR dictionaries.
 *
 * Output: JSON report with issues by severity to stdout.
 */
const path = require('path');
const { chromium } = require('playwright');
const { detectServer } = require('../../scripts/detect-server');
const { createContext, setupPageListeners } = require('../../scripts/pw-helpers');

// ── Dictionaries ──────────────────────────────────────────────────────

/** Words that are missing accents — maps wrong → correct */
const ACCENT_PATTERNS = {
  'usuario': 'usuário',
  'usuarios': 'usuários',
  'configuracao': 'configuração',
  'configuracoes': 'configurações',
  'patrimonio': 'patrimônio',
  'patrimonios': 'patrimônios',
  'interacao': 'interação',
  'interacoes': 'interações',
  'informacao': 'informação',
  'informacoes': 'informações',
  'opcao': 'opção',
  'opcoes': 'opções',
  'descricao': 'descrição',
  'conexao': 'conexão',
  'conexoes': 'conexões',
  'acao': 'ação',
  'acoes': 'ações',
  'solucao': 'solução',
  'solucoes': 'soluções',
  'atualizacao': 'atualização',
  'atualizacoes': 'atualizações',
  'notificacao': 'notificação',
  'notificacoes': 'notificações',
  'autenticacao': 'autenticação',
  'autorizacao': 'autorização',
  'integracao': 'integração',
  'integracoes': 'integrações',
  'visualizacao': 'visualização',
  'pagina': 'página',
  'paginas': 'páginas',
  'codigo': 'código',
  'codigos': 'códigos',
  'numero': 'número',
  'numeros': 'números',
  'telefone': 'telefone',
  'unico': 'único',
  'valido': 'válido',
  'invalido': 'inválido',
  'obrigatorio': 'obrigatório',
  'necessario': 'necessário',
  'disponivel': 'disponível',
  'impossivel': 'impossível',
  'titulo': 'título',
  'inicio': 'início',
  'horario': 'horário',
  'relatorio': 'relatório',
  'relatorios': 'relatórios',
  'historico': 'histórico',
  'conteudo': 'conteúdo',
  'conteudos': 'conteúdos',
  'frequencia': 'frequência',
  'referencia': 'referência',
  'experiencia': 'experiência',
  'sequencia': 'sequência',
  'gerencia': 'gerência',
  'previa': 'prévia',
  'area': 'área',
  'serie': 'série',
  'analise': 'análise',
  'logica': 'lógica',
};

/** English words that should be translated */
const ENGLISH_LEAKAGE = [
  'Submit', 'Cancel', 'Loading', 'Error', 'Warning', 'Success',
  'Search', 'Filter', 'Sort', 'Delete', 'Remove', 'Edit',
  'Save', 'Update', 'Create', 'Add', 'Close', 'Open',
  'Back', 'Next', 'Previous', 'Confirm', 'Yes', 'No',
  'Settings', 'Profile', 'Account', 'Password', 'Username',
  'Sign in', 'Sign up', 'Sign out', 'Log in', 'Log out',
  'Home', 'About', 'Contact', 'Help', 'Support',
  'Welcome', 'Hello', 'Goodbye',
  'Name', 'Description', 'Title', 'Date', 'Time',
  'Active', 'Inactive', 'Enabled', 'Disabled',
  'Required', 'Optional', 'Invalid',
  'No results', 'No data', 'Not found', 'Empty',
  'Are you sure', 'Please wait', 'Try again',
  'Something went wrong', 'An error occurred',
  'Showing', 'of', 'results', 'items', 'per page',
  'Select', 'Choose', 'Pick',
  'Upload', 'Download',
  'Rows per page', 'Page', 'Total',
];

/** Placeholder text patterns */
const PLACEHOLDER_PATTERNS = [
  /lorem\s+ipsum/i,
  /example\.com/i,
  /\bTODO\b/,
  /\bFIXME\b/,
  /\bXXX\b/,
  /\bHACK\b/,
  /test@test/i,
  /foo\s*bar/i,
  /placeholder/i,
  /john\s+doe/i,
  /jane\s+doe/i,
  /sample\s+text/i,
];

/** English words commonly accepted in PT-BR (not flagged) */
const ACCEPTED_ENGLISH = new Set([
  'dashboard', 'login', 'logout', 'email', 'e-mail', 'status',
  'bot', 'bots', 'chat', 'chats', 'link', 'links',
  'online', 'offline', 'admin', 'app', 'web', 'input',
  'feedback', 'download', 'upload', 'software', 'hardware',
  'desktop', 'notebook', 'mouse', 'marketing', 'design',
  'layout', 'site', 'blog', 'post', 'whatsapp', 'qr code',
  'api', 'token', 'tokens', 'webhook', 'webhooks',
  'ok', 'reset', 'default', 'backup', 'server',
  'frontend', 'backend', 'fullstack', 'framework',
  'id', 'url', 'http', 'https', 'css', 'html',
  'null', 'undefined', 'true', 'false',
]);

// ── Analysis functions ────────────────────────────────────────────────

function checkAccents(text) {
  const issues = [];
  const words = text.toLowerCase().split(/[\s\-_.,;:!?()\[\]{}"'\/\\<>]+/);

  for (const word of words) {
    if (ACCENT_PATTERNS[word]) {
      issues.push({
        severity: 'error',
        type: 'missing-accent',
        found: word,
        expected: ACCENT_PATTERNS[word],
        message: `"${word}" deveria ser "${ACCENT_PATTERNS[word]}"`,
      });
    }
  }

  return issues;
}

function checkEnglishLeakage(text) {
  const issues = [];

  for (const pattern of ENGLISH_LEAKAGE) {
    // Case-insensitive word boundary match
    const regex = new RegExp(`\\b${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    const match = text.match(regex);
    if (match) {
      // Check it's not an accepted word
      if (ACCEPTED_ENGLISH.has(match[0].toLowerCase())) continue;

      issues.push({
        severity: 'error',
        type: 'english-leakage',
        found: match[0],
        message: `Texto em inglês detectado: "${match[0]}" — deveria estar em português`,
      });
    }
  }

  return issues;
}

function checkPlaceholders(text) {
  const issues = [];

  for (const pattern of PLACEHOLDER_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      issues.push({
        severity: 'warning',
        type: 'placeholder',
        found: match[0],
        message: `Texto placeholder detectado: "${match[0]}"`,
      });
    }
  }

  return issues;
}

/**
 * Deduplicate issues between ARIA and innerText extractions.
 */
function deduplicateIssues(issues) {
  const seen = new Set();
  return issues.filter((issue) => {
    const key = `${issue.type}:${issue.found.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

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
    strict: false,
    authCookie: null,
    viewport: '1280x720',
  };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--strict') {
      args.strict = true;
    } else if (arg === '--pages' && argv[i + 1]) {
      args.pages = argv[++i].split(',').map((p) => fixGitBashPath(p.trim()));
    } else if (arg === '--auth-cookie' && argv[i + 1]) {
      args.authCookie = argv[++i];
    } else if (arg === '--viewport' && argv[i + 1]) {
      args.viewport = argv[++i];
    } else if (!arg.startsWith('--')) {
      args.baseURL = arg;
    }
  }

  return args;
}

// ── Test a single page ────────────────────────────────────────────────

async function checkPage(context, baseURL, pagePath, options) {
  const page = await context.newPage();
  const fullURL = new URL(pagePath, baseURL).href;

  setupPageListeners(page);

  const result = {
    url: fullURL,
    path: pagePath,
    issues: [],
    textSources: { ariaLength: 0, innerTextLength: 0 },
    timestamp: new Date().toISOString(),
  };

  try {
    await page.goto(fullURL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    // Extract text via ARIA snapshot
    let ariaText = '';
    try {
      ariaText = await page.locator('body').ariaSnapshot();
    } catch {
      ariaText = '';
    }

    // Extract text via innerText
    let innerText = '';
    try {
      innerText = await page.evaluate(() => document.body.innerText || '');
    } catch {
      innerText = '';
    }

    result.textSources.ariaLength = ariaText.length;
    result.textSources.innerTextLength = innerText.length;

    // Clean ARIA metadata (e.g. "/placeholder:", "- heading", "[level=1]")
    const cleanedAria = ariaText
      .replace(/\/placeholder:/g, '')
      .replace(/\[level=\d+\]/g, '')
      .replace(/^-\s*(heading|textbox|button|link|img|navigation|paragraph|alert|table|row|text)\b/gm, '');

    // Combine both text sources for analysis
    const combinedText = `${cleanedAria}\n${innerText}`;

    // Run all checks
    const allIssues = [
      ...checkAccents(combinedText),
      ...checkEnglishLeakage(combinedText),
      ...checkPlaceholders(combinedText),
    ];

    // Deduplicate
    result.issues = deduplicateIssues(allIssues);

    // Filter by strict mode
    if (!options.strict) {
      result.issues = result.issues.filter((i) => i.severity !== 'info');
    }
  } catch (err) {
    result.issues.push({
      severity: 'error',
      type: 'navigation-error',
      found: err.message,
      message: `Erro ao navegar: ${err.message}`,
    });
  }

  await page.close();
  return result;
}

// ── Main ──────────────────────────────────────────────────────────────

async function main() {
  const args = parseArgs(process.argv);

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

  // Check each page
  const results = [];
  for (const pagePath of args.pages) {
    const result = await checkPage(context, baseURL, pagePath, {
      strict: args.strict,
    });
    results.push(result);
  }

  await context.close();
  await browser.close();

  // Summary
  const allIssues = results.flatMap((r) => r.issues);
  const report = {
    baseURL,
    strict: args.strict,
    pagesCount: results.length,
    timestamp: new Date().toISOString(),
    pages: results,
    summary: {
      totalIssues: allIssues.length,
      errors: allIssues.filter((i) => i.severity === 'error').length,
      warnings: allIssues.filter((i) => i.severity === 'warning').length,
      infos: allIssues.filter((i) => i.severity === 'info').length,
      byType: {
        missingAccent: allIssues.filter((i) => i.type === 'missing-accent').length,
        englishLeakage: allIssues.filter((i) => i.type === 'english-leakage').length,
        placeholder: allIssues.filter((i) => i.type === 'placeholder').length,
      },
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }, null, 2));
  process.exit(1);
});
