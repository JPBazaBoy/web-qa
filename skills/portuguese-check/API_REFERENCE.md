# API Reference — portuguese-check

## JSON Output Schema

```json
{
  "baseURL": "http://localhost:3000",
  "strict": false,
  "pagesCount": 2,
  "timestamp": "2025-01-15T10:30:00.000Z",
  "pages": [
    {
      "url": "http://localhost:3000/dashboard",
      "path": "/dashboard",
      "issues": [
        {
          "severity": "error",
          "type": "missing-accent",
          "found": "usuario",
          "expected": "usuário",
          "message": "\"usuario\" deveria ser \"usuário\""
        },
        {
          "severity": "error",
          "type": "english-leakage",
          "found": "Submit",
          "message": "Texto em inglês detectado: \"Submit\" — deveria estar em português"
        },
        {
          "severity": "warning",
          "type": "placeholder",
          "found": "Lorem ipsum",
          "message": "Texto placeholder detectado: \"Lorem ipsum\""
        }
      ],
      "textSources": {
        "ariaLength": 2500,
        "innerTextLength": 3200
      },
      "timestamp": "2025-01-15T10:30:01.000Z"
    }
  ],
  "summary": {
    "totalIssues": 3,
    "errors": 2,
    "warnings": 1,
    "infos": 0,
    "byType": {
      "missingAccent": 1,
      "englishLeakage": 1,
      "placeholder": 1
    }
  }
}
```

## Issue Types

### `missing-accent` (severity: error)
Words that should have Portuguese diacritical marks but don't.

| Wrong | Correct | Category |
|-------|---------|----------|
| usuario | usuário | -ário |
| configuracao | configuração | -ção |
| configuracoes | configurações | -ções |
| patrimonio | patrimônio | -ônio |
| informacao | informação | -ção |
| opcao | opção | -ção |
| descricao | descrição | -ção |
| conexao | conexão | -ção |
| acao | ação | -ção |
| atualizacao | atualização | -ção |
| notificacao | notificação | -ção |
| autenticacao | autenticação | -ção |
| integracao | integração | -ção |
| pagina | página | -ágina |
| codigo | código | -ódigo |
| numero | número | -úmero |
| unico | único | -único |
| valido | válido | -álido |
| obrigatorio | obrigatório | -atório |
| disponivel | disponível | -ível |
| titulo | título | -ítulo |
| inicio | início | -ício |
| relatorio | relatório | -atório |
| historico | histórico | -órico |
| conteudo | conteúdo | -eúdo |
| area | área | -éa |
| analise | análise | -álise |

### `english-leakage` (severity: error)
English words/phrases that should be translated to Portuguese.

**Buttons and Actions:**
| English | Portuguese |
|---------|-----------|
| Submit | Enviar |
| Cancel | Cancelar |
| Delete | Excluir / Deletar |
| Remove | Remover |
| Edit | Editar |
| Save | Salvar |
| Update | Atualizar |
| Create | Criar |
| Add | Adicionar |
| Close | Fechar |
| Back | Voltar |
| Next | Próximo / Avançar |
| Confirm | Confirmar |
| Search | Buscar / Pesquisar |
| Filter | Filtrar |
| Sort | Ordenar |
| Select | Selecionar |

**Status and Labels:**
| English | Portuguese |
|---------|-----------|
| Loading | Carregando |
| Error | Erro |
| Warning | Aviso |
| Success | Sucesso |
| Active | Ativo |
| Inactive | Inativo |
| Required | Obrigatório |
| Invalid | Inválido |
| No results | Nenhum resultado |
| Not found | Não encontrado |

**Authentication:**
| English | Portuguese |
|---------|-----------|
| Sign in | Entrar |
| Sign up | Cadastrar-se |
| Sign out | Sair |
| Password | Senha |
| Username | Nome de usuário |

### `placeholder` (severity: warning)
Development placeholder text that should be replaced.

| Pattern | Description |
|---------|-------------|
| `lorem ipsum` | Placeholder text |
| `example.com` | Example domain |
| `TODO` | Unfinished code marker |
| `FIXME` | Bug marker |
| `test@test` | Test email |
| `foo bar` | Development placeholder |
| `John Doe` / `Jane Doe` | Placeholder names |

## Accepted English Words

These English words are commonly used in Brazilian Portuguese tech contexts and are **not flagged**:

`dashboard`, `login`, `logout`, `email`, `status`, `bot`, `chat`, `link`, `online`, `offline`, `admin`, `app`, `web`, `input`, `feedback`, `download`, `upload`, `software`, `hardware`, `desktop`, `notebook`, `mouse`, `marketing`, `design`, `layout`, `site`, `blog`, `post`, `WhatsApp`, `QR Code`, `API`, `token`, `webhook`, `ok`, `reset`, `default`, `backup`, `server`, `frontend`, `backend`, `fullstack`, `framework`, `ID`, `URL`

## CentralControl-Specific Issues

Common PT-BR issues found in this project:

| File Pattern | Common Issue |
|-------------|-------------|
| `Button` components | English button labels (Submit, Cancel) |
| Form `placeholder` props | English placeholder text |
| Error messages | English error strings from backend |
| Table headers | English column names |
| Empty states | English "No data" messages |
| Toast notifications | Mixed language messages |

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success (JSON report on stdout) |
| 1 | Error (JSON error object on stdout) |
