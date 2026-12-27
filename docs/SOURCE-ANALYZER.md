# Source Code Analyzer — complemento V2.1 (análise estática)

Extraia o conteúdo do ZIP na raiz da V2, onde estão `package.json`, `src/`, `config/` e `scripts/`. Nenhum arquivo existente é substituído. Usa Node 20+ e o TypeScript já declarado na V2 (`npm install` se ainda não instalado). Não altera os scripts npm, os testes Playwright, o BDD ou o Quality Gate.

## Validar

```powershell
node scripts/validate-source-analyzer.mjs
node scripts/source-analyzer.mjs --config config/source-demo.json
```

A segunda execução inventaria `src/demo` e `tests`. São esperadas 24 declarações de teste, não 24 aprovações. A saída informa o diretório único em `reports/source-analysis/source-demo/`. Para abrir o último relatório no PowerShell:

```powershell
$run = Get-ChildItem .\reports\source-analysis\source-demo -Directory | Sort-Object LastWriteTime -Descending | Select-Object -First 1
Get-Content (Join-Path $run.FullName 'analysis.md')
```

`analysis.json` contém arquivos, linguagens, dependências (nomes), símbolos, rotas candidatas, referências encontradas, declarações de testes e sugestões. `analysis.md` é a versão para leitura humana. Cada execução usa uma pasta nova, separada dos relatórios de execução.

## Cliente autorizado

Copie `config/source-client.example.json` para `config/source-client.local.json` e ajuste `id`, `projectRoot`, `sourceRoots`, `testRoots`. `projectRoot` pode ser absoluto (ex.: `C:/projetos/cliente`) ou relativo à raiz do executor V2. As listas de diretórios são relativas ao projeto analisado e não podem escapar dele. Use `testRoots: []` se não houver uma pasta de testes separada. Defina `authorized: true` somente se tiver permissão para analisar o código. Execute:

```powershell
node scripts/source-analyzer.mjs --config config/source-client.local.json
```

## Provedor de IA opcional (Ollama local ou OpenAI)

O padrão não utiliza IA. Configure `ai.enabled: true` e `ai.provider` (`ollama` ou `openai`) no JSON local, depois use `--ai`. Ollama continua disponível localmente. Para OpenAI, configure `OPENAI_API_KEY` no ambiente e, opcionalmente, `OPENAI_MODEL` ou `ai.model`:

```powershell
$env:OPENAI_API_KEY = "sua-chave"
node scripts/source-analyzer.mjs --config config/source-client.local.json --ai
```

Na análise de inventário, somente métricas agregadas, frameworks e categorias de sugestões são enviados ao provedor; código-fonte, títulos, rotas e credenciais não são incluídos. A análise é complementar e não verificada. Se a chamada falhar, os relatórios estáticos são preservados e o comando retorna erro.

Para gerar rascunhos de testes Playwright:

```powershell
npm run qa:generate -- --config config/source-client.local.json
```

Por padrão, envia somente inventário, nomes/títulos dos testes e sugestões. `--include-source` inclui trechos do código nos prompts e, com OpenAI, envia esses trechos ao serviço cloud. Use somente com autorização e após avaliar a política de dados. A saída fica sob `reports/ai-generated/` e não é descoberta nem executada pelo Playwright. Revise os testes e copie apenas os aprovados para a pasta de testes autorizada antes de rodar `npm run qa`.

## Escopo e limites

- Leitura local, sem executar/importar o código do cliente; sem acessar Bitrix, Azure ou Jira.
- Inventário por extensão de várias linguagens; AST TypeScript apenas para JS/TS. Rotas reconhecidas: chamadas simples de routers e comparações literais de método/path no Node HTTP. Prefixos montados, decorators, rotas regex/dinâmicas, frameworks diferentes e código gerado precisam de revisão.
- Referências por nomes de chamadas ou padrões de rota são indícios, não comprovação de cobertura; chamadas de preparação e limpeza também podem ser encontradas. Testes parametrizados/dinâmicos não são expandidos. O scanner estático não mede cobertura de linhas/branches e não executa testes. Sugestões não são bugs confirmados.
- Exclui diretórios ocultos, dependências, relatórios, fixtures, diretórios/nomes comuns de segredos e links simbólicos internos; limites de 2.000 arquivos, 20.000 entradas, 512 KiB por arquivo. Isso não garante ausência de dados sensíveis; revise o escopo e os relatórios antes de compartilhá-los. Use apenas pastas dedicadas e autorizadas.
- O scanner é manual e não grava no projeto analisado. Rascunhos de IA são armazenados nos relatórios locais e não são executados automaticamente.
