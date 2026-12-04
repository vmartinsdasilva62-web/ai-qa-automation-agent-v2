# Integração com seu AI BDD Agent

Esta entrega é um MVP independente e não modifica seu agente existente. Nenhum código do AI BDD Agent foi inspecionado. Antes de adaptar, identifique os módulos e endpoints reais, o processo de inicialização e os limites autorizados.

1. Use uma cópia local do AI BDD Agent com fixtures sintéticas. Nunca aponte testes para o Bitrix24 de produção.
2. Exporte funções puras (por exemplo, normalização de requisitos ou montagem de prompt) e use `tests/unit/` para validar as regras diretamente.
3. Injete dependências no serviço (cliente Bitrix, cliente de IA, persistência) e use mocks/fixtures controlados em testes de integração. Evite chamadas externas e geração não determinística.
4. Configure a inicialização do app de teste no `webServer` de `playwright.config.ts` e altere `baseURL` para o endereço local autorizado. Substitua os endpoints demonstrativos pelos contratos reais em `tests/api/`.
5. Para E2E, escolha jornadas reais da interface, se houver. Se o agente for apenas CLI/API, não invente uma interface: automatize a jornada pela API ou adicione um dashboard futuramente. Ajuste o quality gate para as suítes aplicáveis, documentando essa decisão.
6. Utilize `npm test` e revise o HTML e o resumo. Não aprove uma entrega com base apenas em hipóteses geradas por IA.

## Exemplo de contrato futuro (não implementado)

- Dado um requisito fictício de autenticação, quando o gerador de BDD recebe o requisito e um provedor simulado retorna um resultado válido, então o serviço deve produzir um cenário Gherkin com Given/When/Then.
- Dado um erro do provedor, quando o agente tenta gerar cenários, então deve tratar o erro sem divulgar chaves ou credenciais.

Não há geração automática de testes, integração Bitrix/GitHub por API ou leitura de código por IA nesta versão. O GitHub Actions está configurado para executar as suítes existentes. Essas funcionalidades exigem desenvolvimento adicional e revisão de segurança.
