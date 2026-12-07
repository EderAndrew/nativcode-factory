# Quickstart — validar o OrçaPro (spec 007)

Guia de verificação. Contratos: [ui](contracts/ui.md), [documento](contracts/documento.md),
[domínio](contracts/dominio.md), [arquivo](contracts/arquivo.md),
[publicação](contracts/publicacao.md). Resultados registrados em `validation.md`.

## 1. Pré-requisitos

```sh
nvm use                                   # Node 24
pnpm install --frozen-lockfile
pnpm --filter @nativcode/precifica-web exec playwright install chromium   # se ainda não houver
```

## 2. Verificação automatizada

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build        # raiz (inclui infra/ e boundaries)
pnpm format:check
pnpm exec turbo run test:e2e --filter=@nativcode/orcapro-web  # build + E2E (Chromium, porta 4176)
pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web --filter=@nativcode/precifica-web --filter=@nativcode/site-web   # regressão (SC-012)
node --test "infra/**/*.test.mjs"
shellcheck infra/servidor/visitas.sh infra/servidor/levantamento.sh
pnpm audit --prod --audit-level high
```

Um teste isolado:

```sh
pnpm --filter @nativcode/orcapro-web exec vitest run src/domain/paginar.test.ts
pnpm --filter @nativcode/orcapro-web exec playwright test e2e/us7-arquivo.spec.ts --project=celular
```

Esperado: tudo verde; `csp-estatica` informa as páginas e hashes; JS inicial ≤ 200 KB
gzip (soma dos scripts de `out/index.html`), sem jsPDF.

## 3. Cenários manuais rápidos (`pnpm --filter @nativcode/orcapro-web dev` ou `out/`)

| #   | Cenário                                                           | Esperado                                                                 |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1   | Abrir a página                                                    | Prévia "Exemplo"; seções 1–4 abertas; selo "Exemplo"                     |
| 2   | Pedir PDF sem preencher                                           | Seção 1 abre, foco em "Nome ou razão social", resumo anunciado           |
| 3   | Fornecedor, cliente, 2 itens (6 × R$ 200,00; 1 × R$ 3.500,00), 5% | Subtotal R$ 4.700,00; desconto − R$ 235,00; total R$ 4.465,00 (US3)      |
| 4   | Quantidade `2,5`, unidade `m²`                                    | "2,5 m²" na prévia e no PDF                                              |
| 5   | Duplicar, mover, remover e desfazer                               | Foco previsível; um anúncio por ação; totais certos                      |
| 6   | Desconto fixo maior que o subtotal                                | Erro no campo; PDF bloqueado                                             |
| 7   | 40 itens                                                          | 3 páginas; "Página X de Y" na prévia e no PDF, mesma paginação           |
| 8   | Ampliar                                                           | Diálogo; `Esc` fecha; foco volta a "Ampliar"                             |
| 9   | Logotipo PNG, depois SVG                                          | PNG aceito; SVG recusado com mensagem                                    |
| 10  | Cor `#FDE68A` em "Outra cor"                                      | Recusada; cor anterior mantida                                           |
| 11  | Salvar, "Novo orçamento", abrir o arquivo                         | Retorno de salvamento; novo sem perguntar (salvo); orçamento volta igual |
| 12  | Editar depois de salvar e recarregar                              | Aviso nativo de saída (no computador)                                    |
| 13  | Abrir `e2e/fixtures/orcamentos/invalido-formato.json`             | Mensagem genérica; nada muda                                             |
| 14  | Imprimir com 3 páginas                                            | Só as folhas, 3 páginas A4                                               |
| 15  | Tema escuro                                                       | Interface escura; documento branco                                       |
| 16  | DevTools → Application                                            | Só `orcapro-tema` em Local Storage; nada em Session, IndexedDB, cookies  |
| 17  | DevTools → Network durante 3–14                                   | Nenhuma requisição com dados; só arquivos do próprio domínio             |
| 18  | 320 px e 390 px                                                   | Sem rolagem horizontal; barra fixa não cobre campo em edição             |

## 4. Evidências de design (research §28)

```sh
pnpm --filter @nativcode/orcapro-web evidencias    # gera specs/007-orcapro-mvp/evidencias/
```

Esperado: 4 capturas (1440/390 × claro/escuro), capturas dos estados de contracts/ui.md,
`orcamento-simples.pdf` (1 página) e `orcamento-varias-paginas.pdf` (3 páginas),
`componentes.md` atualizado. O responsável revisa e aprova no `validation.md` antes da
publicação (SC-011).

## 5. Verificações manuais do responsável

1. Leitor de tela (VoiceOver): fluxo completo, inclusive itens, reordenação, erros e
   diálogos (NFR-013).
2. Safari e Firefox no computador; Android e iOS no celular: PDF, impressão, salvar,
   abrir e aviso de saída, com limitações registradas (NFR-014).
3. Lighthouse no domínio (perfil móvel), INP em modo timespan cobrindo preencher, gerar
   PDF e salvar (NFR-001, NFR-002).
4. Tempo de PDF de 3 páginas no celular de referência ≤ 3 s (NFR-004). Celular de
   referência: perfil móvel padrão do Lighthouse nas medições automatizadas e um Android
   intermediário do responsável nas manuais (spec, Assumptions); registrar modelo,
   navegador e perfil.
5. Usabilidade com ≥ 5 pessoas: orçamento com 3 itens e desconto em ≤ 5 min (SC-001).
6. Aprovação dos textos legais e das evidências visuais.

## 6. Produção (contracts/publicacao.md)

Passos do servidor 1–12 com saídas reais; smoke `node infra/ci/smoke.mjs orcapro`;
rollback de verificação; `sudo bash visitas.sh orcapro 7` sem IP no registro; depois, o
card no site (FR-069) e o smoke do `site`.
