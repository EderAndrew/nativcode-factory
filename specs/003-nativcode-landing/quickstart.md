# Quickstart: validar a landing institucional

**Feature**: [spec.md](spec.md) | **Plano**: [plan.md](plan.md)

Roteiro para provar que a feature funciona. Comandos a partir da raiz do repositório.

## Pré-requisitos

```sh
nvm use                      # Node 24 (.nvmrc)
pnpm install --frozen-lockfile
pnpm --filter @nativcode/site-web exec playwright install chromium   # antes do primeiro E2E
```

## 1. Verificação do pacote e do monorepo

```sh
pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web
pnpm exec turbo run test:e2e --filter=@nativcode/site-web
pnpm lint && pnpm typecheck && pnpm test && pnpm build       # inclui o Precifica (SC-010)
pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web
pnpm format:check
pnpm audit --prod
```

Esperado: tudo com código 0; os E2E do Precifica passam sem nenhuma alteração em
`apps/precifica/` (`git diff --stat main -- apps/precifica` vazio em relação ao início
desta feature).

## 2. Saída estática

```sh
ls apps/site/web/out
```

Esperado: `index.html`, `privacidade/index.html`, `sitemap.xml`, `robots.txt`,
`opengraph-image.png`, ícones e `_next/`. Conteúdo de `sitemap.xml`, `robots.txt`,
metadados e JSON-LD conforme [contracts/seo.md](contracts/seo.md) (coberto pelo E2E).

## 3. Cenários das user stories (E2E, 320 px e 1280 px)

| Cenário                                                                      | Spec            |
| ---------------------------------------------------------------------------- | --------------- |
| Título, apoio e chamada visíveis sem rolar; chamada leva a `#produtos`       | US1             |
| Estado atual "produtos a caminho", sem link de produto                       | US2-3, FR-007   |
| Menu recolhido: abre, Esc fecha e devolve o foco; link fecha e rola          | US4-2/3, FR-011 |
| Só teclado: ordem do contrato, foco visível                                  | US4-4           |
| Sistema escuro → tema escuro; troca; recarga mantém; armazenamento bloqueado | US5             |
| "Vamos conversar?" pela navegação                                            | US6-1           |
| Sem rolagem horizontal, inclusive com texto a 200%                           | US4-1, NFR-010  |
| axe sem violações A/AA nos dois temas                                        | SC-006          |
| Nenhuma requisição a outro domínio; só `color-scheme` gravado                | SC-013          |

Estados de produto com dados de teste (Vitest): um produto disponível, nenhum, produto
fictício novo e produto descontinuado (US2, US7, SC-008).

## 4. Vitrine do hero

Abrir o Precifica localmente (`pnpm --filter @nativcode/precifica-web dev`), informar
matéria-prima R$ 1.200,00, margem 30 e taxas 0. Esperado: preço sugerido R$ 1.714,29, o
mesmo valor da vitrine (FR-002a).

## 5. Desempenho (NFR-001, NFR-002)

Servir `apps/site/web/out` com compressão gzip (como no Precifica, `validation.md` da spec
002, T062) e rodar o Lighthouse 12 três vezes em modo celular e três em computador:

```sh
npx -y lighthouse@12 http://127.0.0.1:<porta>/ --form-factor=mobile --output=json --output-path=<arquivo>
npx -y lighthouse@12 http://127.0.0.1:<porta>/ --preset=desktop --output=json --output-path=<arquivo>
```

Esperado: ≥ 95 em Performance, Accessibility, Best Practices e SEO; LCP ≤ 2,5 s; CLS ≤
0,1. JavaScript de `out/index.html` ≤ 190 KB gzip. Registrar a configuração e os números
no `validation.md`.

## 6. Verificações manuais

- VoiceOver (macOS ou iOS): marcos, títulos, nome do botão de tema, "site externo" no
  link de produto, vitrine ignorada.
- Safari/WebKit: menu (popover), tema sem piscar, rolagem.
- Zoom real do navegador até 200%.
- Teste de compreensão de 5 segundos com pelo menos 5 pessoas do público (SC-001).
- Revisão de conteúdo: textos **(proposta)** aprovados, nenhuma informação fictícia
  (SC-012), Política de privacidade aprovada (FR-018).

## 7. Antes de publicar (fora desta spec)

```sh
pnpm --filter @nativcode/site-web verify:release
```

Esperado: falha enquanto `contato.email` for `null`. Depois: endereço informado, e, se o
Precifica estiver `disponivel`, a URL dele respondendo por HTTPS. Domínio, HTTPS,
cabeçalhos (incluindo o hash do script de tema na CSP) e smoke test ficam na spec de
publicação.
