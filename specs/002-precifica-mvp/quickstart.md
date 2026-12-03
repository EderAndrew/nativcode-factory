# Quickstart / Validação — 002 Precifica MVP

Guia para executar e validar o Precifica **depois da implementação**. Os resultados
esperados vêm da [spec](spec.md) e dos [contratos](contracts/); nada aqui foi executado
ainda. Registre a saída real de cada passo em `validation.md`.

## Pré-requisitos

- Fundação da spec 001: Node 24 (`nvm use`), pnpm 11.25.0, `pnpm install --frozen-lockfile`.
- Para os testes E2E: `pnpm --filter @nativcode/precifica-web exec playwright install chromium`
  (baixa o Chromium do CDN do Playwright).
- Opcional (privacidade): `pnpm --filter @nativcode/precifica-web exec next telemetry disable`.

## 1. Verificação do pacote (SC-011, SC-012)

```sh
pnpm lint                                                    # inclui fronteiras
pnpm exec turbo run lint typecheck test build --filter=@nativcode/precifica-web
ls apps/precifica/web/out/index.html                         # exportação estática
```

Esperado: tudo com código 0; o build roda só para o Precifica e suas dependências de
workspace (nenhum outro produto); `out/` contém `index.html` e os assets.

## 2. Regras de negócio (SC-003, SC-004, SC-012)

```sh
pnpm --filter @nativcode/precifica-web test
```

Esperado: os testes do domínio passam, cobrindo os Cenários 1–12, E1–E10, limites e
invariantes ([contrato do domínio](contracts/domain.md)).

## 3. Fluxo no navegador (SC-002, SC-005–SC-009, SC-016)

```sh
pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web
```

Esperado (Chromium, viewports de 320 px e de computador):

| Verificação                                                                                              | Critério       |
| -------------------------------------------------------------------------------------------------------- | -------------- |
| Cenário 2 digitado: preço R$ 166,67, taxas R$ 16,67, lucro R$ 50,00, 30,00%                              | SC-002, SC-003 |
| Cenário 5, entrada `1.234,56`, margem vazia: nenhum preço, mensagem correta                              | SC-004         |
| Copiar: área de transferência = texto do Cenário 2 ([contrato](contracts/copy-text.md))                  | SC-005         |
| Cópia negada: aparece o texto para cópia manual, com foco                                                | SC-005         |
| Limpar: campos vazios, orientação do Cenário 7, foco no primeiro campo                                   | SC-006         |
| 320 px: `scrollWidth ≤ clientWidth`; fluxo completo só com teclado                                       | SC-007         |
| Após carregar, digitar e copiar: 0 requisições de rede                                                   | SC-008         |
| Valores ausentes da URL, do `localStorage`, `sessionStorage`, cookies e IndexedDB; recarregar limpa tudo | SC-009         |
| axe (regras WCAG 2.x A/AA) sem violações nos estados inicial, erro e `ok`                                | SC-016         |

## 4. Verificações manuais

Registrar data, dispositivo e navegador:

- **Leitor de tela** (VoiceOver no macOS ou iOS): erros anunciados uma vez ao sair do
  campo; resultado anunciado após a pausa, sem anúncio a cada tecla (NFR-017); "Resultado
  copiado." anunciado.
- **Safari/WebKit** (iOS ou macOS): fluxo principal, teclado decimal com vírgula, cópia.
- **Zoom de texto 200%** e escala de texto do sistema: sem perda de conteúdo.
- **Contraste**: conferir a paleta final contra research.md §9.
- **Identidade** (SC-010): nome, cores, tipografia e favicon próprios.

## 5. Segurança e escopo (SC-013, SC-014, NFR-018 a NFR-026)

```sh
pnpm audit --audit-level high
pnpm --filter @nativcode/precifica-web ls --depth 0       # comparar com plan.md, "Dependências"
git grep -nE 'dangerouslySetInnerHTML|localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(' -- apps/precifica
git grep -nE 'https?://' -- apps/precifica/web/src
```

Esperado: audit sem crítica/alta; só as dependências justificadas; as buscas não retornam
nada (exceto, na última, URLs de documentação em comentários, se houver).

## 6. Pendências que não são validadas aqui

- SC-015 (60 segundos): exige teste com usuários representativos.
- Publicação, cabeçalhos de segurança (CSP, HSTS) e domínio: spec de publicação.
- Merge na `main`: depende da spec 003 (CI) já integrada (ADR 0002).
