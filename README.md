# AI QA Automation Agent — V2 (0.2.0)

**Playwright | TypeScript | Node.js | Optional BDD, local AI & OpenAI**

Independent, configurable QA automation for different projects. The existing regression tests remain in `tests/` (including the API-04 raw JSON fix). No mandatory CRM, BDD, AI, n8n or paid API. This is a development release; see validation status below.

## 🇧🇷 Instalação e execução (Windows)

Extraia esta versão em uma pasta nova, por exemplo `C:\ai-qa-automation-agent-v2`. Não sobrescreva a V1 homologada nem o AI BDD Agent original. Node.js 22 recomendado.

```powershell
cd C:\ai-qa-automation-agent-v2
npm install
npx playwright install chromium
npm run typecheck
npm run validate:core
npm test
```

Se PowerShell bloquear `npm.ps1`, use `npm.cmd` e `npx.cmd` no lugar. Execute um perfil por vez. Feche qualquer servidor antigo do demo ou relatório antes de executar novamente. Não execute com um diretório de relatórios apontando para um symlink externo.

## Modos e exemplos

| Comando | Perfil | Resultado previsto |
|---|---|---|
| `npm test` | Avançado, demo original, sem BDD/IA | regressão completa |
| `npm run qa -- --config config/quick-demo.json` | Rápido, API GET + título/heading | 2 testes |
| `npm run qa -- --config config/custom-demo.json` | Avançado, pasta independente | 2 testes |
| `npm run bdd -- --config config/intelligent-demo.json` | BDD estruturado, sem executar testes | 2 cenários |
| `npm run qa -- --config config/intelligent-demo.json` | BDD estruturado + regressão | regressão completa, 2 cenários vinculados |
| `npm run qa -- --config config/import-bdd-demo.json` | Importação `.feature` + regressão | regressão completa, 1 cenário vinculado |

Os números são expectativas baseadas no código, não resultados de execução Playwright desta versão. `mode` identifica o perfil; `target`, `suites`, `bdd.enabled` e `ai.enabled` controlam o comportamento de verdade, independentemente do nome do modo.

`npm run test:unit`, `test:integration`, `test:api`, `test:e2e`, `test:headed`, `test:ui`, `test:list` continuam disponíveis para o demo. São comandos diretos do Playwright e NÃO atualizam o Quality Gate consolidado. Use `npm test` para consolidar.

## Configuração por cliente

Copie `config/quick-client.example.json` para um arquivo `config/cliente.local.json`. Defina um ID exclusivo, a URL autorizada, os endpoints e os títulos esperados. `authorized: true` deve ser definido somente se você tiver autorização. O modo rápido disponibiliza verificações GET e navegação/título/heading; não descobre automaticamente login, cadastro ou checkout. Esses fluxos e seus seletores/massas devem ser implementados como testes do cliente.

Para testes customizados, copie o exemplo `config/custom-demo.json` e altere o ID, `target: custom`, `startDemo: false`, `authorized: true` e `baseURL`. Crie `clients/<id>/tests/{unit,integration,api,e2e}/` com os testes aprovados. Selecione somente as suítes aplicáveis. Testes unitários e integração exigem acesso ao código ou dependências relevantes. A V1 demonstrativa nunca é redirecionada a um servidor externo. Os testes customizados são código executável: revise-os e use um ambiente isolado e autorizado. Não há sandbox automático.

## Requisitos e BDD opcionais

- JSON canônico: `examples/requirements/manual.json`.
- Exportações locais: `config/azure-export.example.json`, `config/jira-export.example.json`, `config/bitrix-export.example.json`. `itemsPath` localiza o array; `mapping` associa campos canônicos a caminhos de propriedades. As amostras são fictícias. Não são conectores REST ao vivo.
- BDD existente: copie arquivos `.feature` sanitizados do seu AI BDD Agent para `examples/requirements/private/`, aponte `bdd.source.path` para o arquivo/pasta em uma cópia local de `config/import-bdd-demo.json`. Não coloque entradas na pasta `reports/`, que é regenerada. O original não precisa ser modificado nem estar rodando.
- `structured`: gera Gherkin determinístico quando cada cenário contém `title`, `given`, `when`, `then` explícitos; sem esses dados sinaliza revisão em vez de inventar um caso.
- `ollama` / `openai`: gera rascunhos em português usando requisitos normalizados; tags de mapeamento não são confiadas à IA. Requer revisão humana. `feature`: importa cenários simples PT/EN, inclusive cabeçalhos numerados do agente anterior. Background, Scenario Outline, tabelas e docstrings não são suportados nesta versão e geram pendências/invalidade.

Exemplo de associação explícita após revisão de equivalência funcional:

```gherkin
# language: pt
Funcionalidade: Gestão de tarefas
  @pw-API-04
  Cenário: Rejeitar JSON malformado
    Dado que o endpoint está disponível
    Quando o cliente envia bytes de JSON malformado
    Então a API retorna HTTP 400 e Invalid JSON
```

O identificador deve corresponder ao prefixo do título do teste (`API-04 | ...`). Um vínculo não prova equivalência sem revisão humana. Cenários sem mapeamento, inválidos, ambíguos, rascunhos e não executados nunca são considerados aprovados. BDD não gera automaticamente código Playwright nesta versão.

### IA local (opcional)

Somente se desejar, instale Ollama e baixe um modelo local (pode exigir rede inicialmente):

```powershell
ollama pull qwen2.5-coder:3b
npm run bdd -- --config config/ollama-demo.json
npm run qa -- --config config/ollama-demo.json
```

`bdd.mode: ollama` requer `ai.enabled: true`. `ai.analyzeFailures: true` habilita análise após os testes. A IA recebe requisitos autorizados ou resumo dos casos e oferece hipóteses, não diagnósticos comprovados. Não envie credenciais ou dados confidenciais nos textos. A falha da análise de IA não altera o gate técnico.

Para OpenAI, configure `ai.provider: "openai"` (e `bdd.mode: "openai"` para geração BDD), `ai.enabled: true` e `OPENAI_API_KEY` no ambiente. O modelo padrão é `gpt-4o-mini`; `OPENAI_MODEL` ou `ai.model` pode substituí-lo. A chave não deve ser gravada no JSON nem commitada.

Para gerar rascunhos Playwright, use `npm run qa:generate -- --config config/source-client.local.json`. A saída fica fora da descoberta de testes e não é executada automaticamente. Por padrão são enviados metadados de análise; `--include-source` inclui trechos do código no prompt e, portanto, compartilha esse código com o provedor cloud se OpenAI estiver selecionado. Revise os testes e copie apenas os aprovados para a pasta de testes autorizada.

## Qualidade, histórico e execução

- `npm run test:smoke` executa o perfil local rápido; `npm run test:performance` mede o p95 de 10 respostas do endpoint de saúde, com limite configurável no perfil. É um baseline, não teste de carga.
- `npm run qa -- --config config/cross-browser-demo.json` habilita Chromium, Firefox e WebKit. Instale-os com `npx playwright install chromium firefox webkit`; Chromium permanece o padrão.
- `npm run dashboard` abre `http://127.0.0.1:4174`. Execuções consolidadas mantêm histórico em `reports/history.jsonl`.
- `npm run qa:all -- --configs config/demo.json,config/quick-demo.json` executa vários perfis sequencialmente.
- `npm run qa:impact -- --base origin/main` gera um mapa estático de impacto para PRs. É consultivo: a CI continua executando regressão completa.
- `docker build -t ai-qa-agent .` cria a imagem que executa `npm test`.

## Relatórios e gates

- Demo padrão: `reports/summary.md`, `reports/summary.json`, `reports/html`, `reports/evidence`.
- Outros perfis: `reports/clients/<id>/` com os mesmos arquivos e, se habilitado, `bdd/plan.json`, `bdd/traceability.md`, `bdd/traceability.json`, `ai-analysis.md`.
- Test gate: PASSED apenas quando todas as suítes selecionadas executam, sem falhas, erros, testes ignorados, resultados instáveis ou desconhecidos. FAILED ou INCOMPLETE retornam exit code 1.
- BDD gate separado: se `requireMapped: true`, rastreabilidade incompleta também bloqueia o gate final. A IA opcional não pode alterar o resultado do Playwright.
- Relatórios de cada perfil são substituídos na execução seguinte. Preserve evidências desejadas antes de rodar novamente.

```powershell
Get-Content .\reports\summary.md
npx playwright show-report reports/clients/quick-demo/html --port 9324
Get-Content .\reports\clients\intelligent-demo\bdd\traceability.md
```

## 🇺🇸 Overview

The modular engine runs approved unit, integration, API, performance-smoke and browser tests with Playwright. Quick profiles use configured read-only GET and page checks. Custom profiles load separate client suites. Advanced and intelligent profiles can also use the local demo. A generic JSON import layer maps exported requirements into a common schema; existing Gherkin files can be imported without running the original BDD agent. Structured, Ollama, or OpenAI generation creates reviewable BDD and Playwright drafts; generated code is never executed automatically. V8 function coverage, a local history dashboard, and configurable cross-browser runs are included.

Install with `npm install`, `npx playwright install chromium`, `npm run typecheck`, then `npm test`. See the command table above for profile-specific examples. Use authorized targets only and keep client materials and reports private. Original demo tests, generic profile tests and custom client tests are separate.

## Validation & roadmap

Run `npm run validate:core`, `node scripts/validate-source-analyzer.mjs`, `npm run typecheck`, then `npm test`. OpenAI credentials, Ollama, Firefox/WebKit, Docker, and hosted GitHub Actions need external services/accounts and were not exercised automatically. See `docs/V2-REUSE.md` for limitations. Existing V1 docs are historical.

Publishing code to GitHub or creating a Fiverr listing requires account-level user action and is not done by these local changes.
