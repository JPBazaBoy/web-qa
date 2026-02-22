# API Reference — visual-test

## JSON Output Schema

The skill outputs a JSON object to stdout with this structure:

```json
{
  "baseURL": "http://localhost:3000",
  "viewport": "1280x720",
  "ariaOnly": false,
  "pagesCount": 2,
  "timestamp": "2025-01-15T10:30:00.000Z",
  "pages": [
    {
      "url": "http://localhost:3000/login",
      "path": "/login",
      "consoleErrors": ["Failed to load resource: 404"],
      "consoleWarnings": ["React does not recognize the `isActive` prop"],
      "pageErrors": ["TypeError: Cannot read property 'name' of undefined"],
      "networkFailures": [
        {
          "url": "http://localhost:3001/api/health",
          "method": "GET",
          "failure": "net::ERR_CONNECTION_REFUSED",
          "resourceType": "fetch"
        }
      ],
      "ariaSnapshot": "- heading \"Login\" [level=1]\n- textbox \"Email\"\n- textbox \"Senha\"\n- button \"Entrar\"",
      "screenshotPath": "/tmp/web-qa/login_2025-01-15T10-30-00-000Z.png",
      "layoutCheck": {
        "hasOverflow": false,
        "overflowElements": []
      },
      "timestamp": "2025-01-15T10:30:01.000Z"
    }
  ],
  "summary": {
    "totalConsoleErrors": 1,
    "totalPageErrors": 1,
    "totalNetworkFailures": 1,
    "pagesWithOverflow": 0
  }
}
```

## Field Details

### `consoleErrors` (string[])
Browser `console.error()` calls. Common patterns:
- `"Failed to load resource: the server responded with a status of 500"` — backend bug
- `"Access to fetch has been blocked by CORS policy"` — Express CORS misconfigured
- `"404 (Not Found)"` — missing endpoint or asset

### `consoleWarnings` (string[])
Browser `console.warn()` calls. Usually non-critical React warnings.

### `pageErrors` (string[])
Uncaught JavaScript exceptions. Always bugs:
- `"TypeError: Cannot read property 'X' of undefined"` — API returned null
- `"Unhandled promise rejection"` — unhandled async error

### `networkFailures` (object[])
Failed HTTP requests captured via Playwright `requestfailed` event:
- **`url`**: Full URL of the failed request
- **`method`**: HTTP method (GET, POST, etc.)
- **`failure`**: Error text from the browser
- **`resourceType`**: `fetch`, `xhr`, `stylesheet`, `script`, `image`, etc.

Common failure patterns:
| Failure | Meaning |
|---------|---------|
| `net::ERR_CONNECTION_REFUSED` | Backend server not running |
| `net::ERR_NAME_NOT_RESOLVED` | DNS failure / wrong hostname |
| `500 Internal Server Error` | Backend bug |
| `404 Not Found` | Missing API endpoint |
| `CORS error` | Cross-origin policy blocks request |

### `ariaSnapshot` (string)
ARIA accessibility tree of `<body>`. Format:
```
- heading "Dashboard" [level=1]
- navigation "Menu principal"
  - link "Inicio"
  - link "Clientes"
- table "Lista de clientes"
  - row "Cliente 1 | Ativo"
  - row "Cliente 2 | Inativo"
- button "Adicionar cliente"
```

Useful for:
- Checking page structure without rendering
- Detecting empty states (no content rendered)
- Verifying text content is in PT-BR
- Checking accessibility labels

### `screenshotPath` (string | null)
Absolute path to full-page PNG screenshot. `null` when `--aria-only` is used.
Use the Read tool to view the screenshot image.

### `layoutCheck` (object)
- **`hasOverflow`**: `true` if `document.body.scrollWidth > window.innerWidth`
- **`overflowElements`**: Up to 5 CSS selectors of elements causing overflow

## CentralControl-Specific Routes

| Route | Description | Auth Required |
|-------|-------------|---------------|
| `/` | Landing/login page | No |
| `/login` | Login form | No |
| `/dashboard` | Main dashboard | Yes |
| `/clients` | Client list | Yes |
| `/clients/:id` | Client detail | Yes |
| `/base-de-dados` | Database view | Yes (admin) |
| `/admin` | Admin panel | Yes (admin) |

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success (JSON report on stdout) |
| 1 | Error (JSON error object on stdout) |
