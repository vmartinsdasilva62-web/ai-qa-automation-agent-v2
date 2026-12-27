# V2 — Source review and reuse

## Reviewed original GitHub files

Repository: https://github.com/vmartinsdasilva62-web/qa-ia-agent-BDD (main)

| Original file under ia-bdd-agent/ | Observed behavior | Adaptation in this independent release |
|---|---|---|
| src/agents/parser.js | Extracts title, description, reproduction steps, expected/actual, comments, dev scenarios; filters placeholders; many CRM UFs | Generic canonical fields, configurable JSON field paths, meaningful-text check and narrative builder |
| src/agents/bdd.agent.js | prepare context, structured draft, optional LLM refinement/fallback and final validation; calls linked CRM/evidence services | Separate structured and local AI generation, explicit insufficient-information state, conservative parser; existing output import |
| src/utils/bdd-context.js and bdd-linked-context.js | Enriches from Bitrix timeline, linked items and evidence | Excluded from generic core; future provider-specific adapters |
| src/services/ia.service.js | Optional text providers OpenAI/Ollama and separate vision providers; prompt includes corporate context | Separate OpenAI and local Ollama text adapters with neutral prompts and explicit opt-in; no vision transfer |
| prompts/bdd.txt | PT-BR Gherkin, concrete assertions, use ticket facts, domain-specific vocabulary | Same general QA principles, without company/product terms; actual defects never become passing assertions automatically |
| src/utils/bdd-output.js | Writes individual and aggregate feature files | Separate per-requirement feature files in isolated report folders |
| src/api/http-server.js | POST /bdd/from-item and optional CRM pushes, webhook and fixture endpoints | Not invoked from V2; safer initial integration through existing .feature artifacts |
| src/orchestrator/pipeline.js | Older mock pipeline directly calls OpenAI and reads CRM fields | Not reused as execution entry point |

These are adaptations of selected patterns/interfaces and direct reuse of the original agent's `.feature` output format, NOT a verbatim copy or full port of the original BDD engine. Specialized Gherkin repairs, coverage rules, CRM write-back, linked items and vision processing remain in the original. No actual company cards, outputs, fixtures, webhook configuration, API keys or organization-specific prompts were copied. No GitHub changes were made. Review rights to use any corporate code and keep the original repository private if sensitive content is present; this release does not remove previously published content.

The original Playwright archive was the base for this new folder. The existing 23 regression tests remain separate from quick/custom checks; API-04 now sends raw Buffer bytes as agreed. A separate performance suite adds a health endpoint p95 baseline. Reporter, screenshots, videos, traces and default CI retained. The quality gate now checks configured suites; BDD has a separate optional gate. New per-profile test directories and reports isolate client runs.

## Known limits

- Live Azure DevOps, Jira, Bitrix24, GitHub connectors are not implemented. JSON exports with custom mapping are supported, including dotted keys as path segments. Rich-text conversion and custom field mapping may require preparation.
- The existing original BDD agent can generate `.feature` files independently; no automatic triggering or CRM writes from V2.
- Source analysis suggests candidate gaps; V8 function coverage reports only application source files loaded by Node during the run, not browser JavaScript or unloaded files.
- AI-generated Playwright files are review-only drafts outside Playwright discovery. No generated source code is executed automatically.
- Cross-browser projects are opt-in through config; Chromium remains the default. Performance checks are a small API p95 smoke baseline, not load testing.
- PR impact reports use static direct imports for advice only. CI intentionally continues to execute the full regression suite to avoid false negatives.
- Playwright tests and reports may contain sensitive data (URLs, screenshots, trace payloads). Protect client assets and run only authorized tests.
- Cloud AI, Ollama, cross-browser execution, Docker, and hosted GitHub Actions require user credentials/services or a local environment and are not verified by dependency-free checks.
