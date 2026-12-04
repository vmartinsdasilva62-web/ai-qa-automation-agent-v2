# Source Code Analyzer — complemento V2.1 (análise estática)

Extraia o conteúdo do ZIP na raiz da V2, onde estão `package.json`, `src/`, `config/` e `scripts/`. Nenhum arquivo existente é substituído. Usa Node 20+ e o TypeScript já declarado na V2 (`npm install` se ainda não instalado). Não altera os scripts npm, os testes Playwright, o BDD ou o Quality Gate.

## Validar

```powershell
node scripts/validate-source-analyzer.mjs
node scripts/source-analyzer.mjs --config config/source-demo.json
```

A segunda execução inventaria `src/demo` e `tests`. São esperadas 23 declarações de teste, não 23 aprovações. A saída informa o diretório único em `reports/source-analysis/source-demo/`. Para abrir o último relatório no PowerShell:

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

## Ollama (opcional)

O padrão não utiliza IA. Caso já tenha o servidor local do Ollama disponível, configure `ai.enabled: true`, `ai.model` com o nome de um modelo instalado, e acrescente `--ai`. Exemplo:

```powershell
node scripts/source-analyzer.mjs --config config/source-client.local.json --ai
```

Somente métricas agregadas de inventário, nomes de frameworks reconhecidos e categorias de sugestões são enviados ao endpoint local `127.0.0.1:11434`. Não são enviados código, arquivos, títulos, rotas ou credenciais. `ai-review.md` é complementar e não verificado. Se a chamada falhar, os relatórios estáticos são preservados, mas o comando retorna erro. Ollama não foi homologado neste complemento.

## Escopo e limites

- Leitura local, sem executar/importar o código do cliente; sem acessar Bitrix, Azure ou Jira.
- Inventário por extensão de várias linguagens; AST TypeScript apenas para JS/TS. Rotas reconhecidas: chamadas simples de routers e comparações literais de método/path no Node HTTP. Prefixos montados, decorators, rotas regex/dinâmicas, frameworks diferentes e código gerado precisam de revisão.
- Referências por nomes de chamadas ou padrões de rota são indícios, não comprovação de cobertura; chamadas de preparação e limpeza também podem ser encontradas. Testes parametrizados/dinâmicos não são expandidos. Não mede cobertura de linhas/branches, não executa Playwright nem gera `.spec.ts` ou BDD. Sugestões não são bugs confirmados.
- Exclui diretórios ocultos, dependências, relatórios, fixtures, diretórios/nomes comuns de segredos e links simbólicos internos; limites de 2.000 arquivos, 20.000 entradas, 512 KiB por arquivo. Isso não garante ausência de dados sensíveis em arquivos ou nomes; revise o escopo e os relatórios antes de compartilhá-los. Não publique material de clientes. Use apenas pastas dedicadas e autorizadas.
- A análise é um comando manual, independente dos modos Quick, Advanced e Intelligent. Nenhum arquivo do cliente é gravado pelo scanner; relatórios ficam no executor V2.
