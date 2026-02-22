---
name: portuguese-check
context: fork
model: sonnet
user-invocable: true
disable-model-invocation: false
---

# Portuguese Check — PT-BR Text Verification

This skill verifies that all user-facing text on web pages is properly written in Brazilian Portuguese (PT-BR). It detects:

- **Missing accents**: `usuario` instead of `usuário`, `configuracoes` instead of `configurações`
- **English leakage**: English words that should be translated (Submit, Cancel, Loading, Error)
- **Placeholder text**: Lorem ipsum, example.com, TODO, FIXME
- **Mixed language**: Sentences mixing Portuguese and English

## Usage

```
/portuguese-check                              # Check root page
/portuguese-check --pages /login,/dashboard    # Multiple pages
/portuguese-check --strict                     # Include style suggestions
```

## Arguments

| Argument | Default | Description |
|----------|---------|-------------|
| `[url]` | auto-detect | Base URL of dev server |
| `--pages` | `/` | Comma-separated list of page paths |
| `--strict` | `false` | Include low-severity style suggestions |
| `--auth-cookie` | none | Cookie string for authenticated pages |
| `--viewport` | `1280x720` | Viewport size |

## How to interpret results

Issues are categorized by severity:

- **error**: Must fix — English text where Portuguese is expected, missing critical accents
- **warning**: Should fix — Placeholder text, minor accent issues
- **info**: Nice to fix (only with `--strict`) — Style improvements, consistency

## Accepted English Words

Some English words are commonly used in PT-BR tech contexts and are NOT flagged:
`dashboard`, `login`, `logout`, `email`, `status`, `bot`, `chat`, `link`, `online`, `offline`, `admin`, `app`, `web`, `input`, `feedback`, `download`, `upload`, `software`, `hardware`, `desktop`, `notebook`, `mouse`, `marketing`, `design`, `layout`, `site`, `blog`, `post`, `WhatsApp`, `QR Code`, `API`, `token`, `webhook`

See [API_REFERENCE.md](./API_REFERENCE.md) for full pattern dictionaries and issue categories.
