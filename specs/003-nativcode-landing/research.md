# Research: Landing page institucional da NativCode

**Feature**: [spec.md](spec.md) | **Plano**: [plan.md](plan.md) | **Data**: 2026-12-03

Cada seção registra decisão, motivo e alternativas. Guias do Google modern-web-guidance
consultados (versão de skill `2026_11_26-0b45137d`): `dark-mode`, `dark-mode-toggle`,
`navbar`, `typography`, `visually-stable-font-fallbacks`, `motion`. Documentação do
Next.js lida no pacote instalado (16.4.6, `next/dist/docs`): `static-exports`,
`metadata/sitemap`, `metadata/robots`, `metadata/opengraph-image`.

## 1. Onde a aplicação fica no monorepo

- **Decisão**: `apps/site/web`, pacote `@nativcode/site-web`.
- **Motivo**: a Constitution prevê `apps/<produto>/web`, e o glob `apps/*/*` do workspace
  exige essa profundidade. O site institucional não é um produto, mas é uma aplicação da
  fábrica com ciclo de publicação próprio; tratá-lo como a "aplicação `site`" mantém o
  glob, o `turbo.json` e a verificação de fronteiras (`scripts/check-boundaries.mjs`
  identifica a aplicação pelo segundo segmento e proíbe imports entre `site` e
  `precifica` sem nenhuma mudança). Como a Constitution não prevê esse caso, a decisão é
  registrada no ADR 0006 (exceção de nomenclatura, não de princípio).
- **Alternativas**: `apps/nativcode/web` (confunde a empresa com um produto e com o
  escopo `@nativcode/`); pasta na raiz (`site/`) fora do glob, exigindo mudar
  `pnpm-workspace.yaml` e o verificador de fronteiras; repositório separado (contraria a
  restrição da spec "dentro do monorepo existente").

## 2. Nível de arquitetura e renderização

- **Decisão**: nível A. Next.js 16.4.6 com `output: "export"`, como o Precifica: o build
  gera HTML, CSS, JS, `sitemap.xml`, `robots.txt` e imagens em `out/`. Duas rotas: `/` e
  `/privacidade/`. Sem servidor, banco, CMS, rotas de API ou Server Actions.
- **Motivo**: o conteúdo é estático (SC-009); a stack e as convenções já estão provadas
  no Precifica (ADR 0005), o que reduz risco e mantém a publicação independente (SC-007).
  O Precifica mediu 99 em desempenho no Lighthouse com a mesma base.
- **Alternativas**: HTML/CSS sem framework ou outro gerador estático (menos JS, mas fora
  do catálogo da Constitution e sem as configs da fábrica); renderização no servidor
  (sem necessidade; exige hospedagem com Node).

## 3. Registro de produtos e conteúdo

- **Decisão**: textos e produtos em módulos TypeScript tipados em `src/content/`
  (`produtos.ts`, `site.ts`), lidos no build. Funções puras em `src/content/` derivam o que
  cada parte da página mostra (produtos disponíveis, dados estruturados, entradas do
  sitemap). Situação do produto é um tipo fechado: `disponivel`, `nao-publicado`,
  `indisponivel`, `descontinuado`.
- **Motivo**: FR-008 e NFR-022 pedem um único registro separado do layout; um módulo
  tipado dá validação em tempo de compilação sem dependência (sem Zod: não há entrada do
  usuário nem dado externo). As funções puras tornam os estados "um produto", "nenhum
  produto" e "produto novo" testáveis no Vitest sem gerar builds diferentes (SC-008).
- **Alternativas**: JSON (sem tipos nem união de situações); CMS (fora do escopo);
  variável de ambiente por produto (espalha o registro).

## 4. Estado inicial do Precifica e vitrine do hero

- **Decisão**: o Precifica entra no registro como `nao-publicado`; a seção de produtos
  mostra o estado vazio (FR-007). A vitrine do hero (FR-002a) é um cartão estático com a
  identidade do Precifica (cor `#1e3b30`, etiqueta de preço) e um cálculo real pela regra
  RN-005 do Precifica: custo total R$ 1.200,00, margem 30%, taxas 0% → preço
  R$ 1.714,29 (1.200 / 0,70 = 1.714,2857…, arredondado para cima ao centavo, RN-005/RN-009).
  O cartão é `aria-hidden="true"`, traz a etiqueta visível "Exemplo" e não é link.
- **Motivo**: decisão do responsável (Clarifications). O valor é fixo no conteúdo porque
  a landing não pode importar código do Precifica (Constitution II); a conferência é
  manual, no próprio Precifica (quickstart §4).
- **Alternativas**: calcular com uma cópia da regra (duplicação sem ganho); embutir o
  Precifica num iframe (dependência funcional, proibida pela spec).

## 5. Tema claro e escuro

- **Decisão**: seguir os guias `dark-mode` e `dark-mode-toggle`.
  - `<meta name="color-scheme" content="light dark">` no `<head>` e, logo depois, um
    script inline mínimo (não módulo, não `defer`) que aplica a escolha salva em
    `localStorage` (`color-scheme` = `light` | `dark`) ao atributo `data-color-scheme`
    do `<html>`, dentro de `try…catch` (armazenamento bloqueado → segue o sistema, sem
    erro). O meta fica sempre `light dark`.
  - CSS: `:root { color-scheme: light dark }` e `:root[data-color-scheme="dark"]` /
    `[data-color-scheme="light"]` fixam o esquema; cores com `light-dark()` sobre tokens brutos, com
    fallback por `prefers-color-scheme` para navegadores sem `light-dark()` (Baseline
    2024-05, "newly available": o fallback é obrigatório pelo guia).
  - Controle de **dois estados**: alterna para o oposto do tema exibido; se o alvo
    coincide com o sistema, remove o valor salvo (volta a seguir o sistema); caso
    contrário, salva o valor literal. Sincroniza entre abas pelo evento `storage`.
  - Sem JavaScript, a página segue o sistema e nada quebra.
  - **Ajuste na implementação (T042)**: o guia muda o `content` do próprio meta, mas o
    React 19 identifica o `<meta>` pelo `content` na hidratação; com o `content` já
    trocado pelo script, ele insere um segundo meta `light dark` e os seletores passam a
    valer para os dois temas. A escolha foi para um atributo do `<html>`, que a
    hidratação não altera (evidência em validation.md, Phase 7).
- **Motivo**: cumpre FR-013 a FR-015 sem piscar o tema oposto, com a menor quantidade de
  JS no caminho crítico.
- **Registro de divergência**: o guia recomenda **não** ter um botão de tema permanente
  no cabeçalho para a maioria dos sites. A spec o exige (RF-007 da descrição, US5), e a
  decisão do responsável prevalece; o plano adota o modelo de dois estados que o guia
  recomenda justamente para controles no cabeçalho.
- **Consequência de segurança**: o script inline exige o hash SHA-256 dele na CSP de
  produção (`script-src 'sha256-…'`). O hash é calculado no build e informado à spec de
  publicação (NFR-017). **Correção (T043)**: o build do Next também gera scripts inline
  próprios (bootstrap do Turbopack e o payload RSC em `self.__next_f`), com conteúdo que
  muda a cada build; a CSP da spec de publicação precisa tratar deles (validation.md,
  Phase 7).
- **Alternativas**: classe `.dark` aplicada por JS (o guia desaconselha: falha sem JS);
  cookie (desnecessário e contrário a NFR-019); três estados no cabeçalho (o guia
  reserva para telas de configuração).

## 6. Navegação em telas estreitas

- **Decisão**: guia `navbar`. Um único `<nav aria-label="Principal">` com a lista de
  links; botão "Menu" com `popovertarget` e `aria-controls`; a lista é `popover="auto"`
  quando recolhida. Um script mede se a linha (marca, links, botão de tema) cabe e aplica
  `is-wide` ao cabeçalho, removendo o atributo `popover` — sem breakpoint fixo. Sem
  script, o cabeçalho fica recolhido e o popover nativo funciona.
  - Esc, clique fora e devolução do foco: nativos do popover (FR-011).
  - Ao escolher um link de seção, um manipulador fecha o popover (`hidePopover()`), o
    que o popover não faz sozinho com links de âncora.
  - Fallback do Popover (Baseline 2025-01, "newly available"): carregar
    `@oddbird/popover-polyfill` 0.7.3 **só** quando `HTMLElement.prototype` não tem
    `popover` (import dinâmico, fora do bundle principal); estilos combinam
    `:popover-open` com `.\:popover-open`.
  - Posicionamento com `anchor()` precedido de deslocamento fixo como fallback (Anchor
    Positioning é Baseline 2026-01).
- **Motivo**: menor JS, acessibilidade nativa e nenhum `role="menu"` (é navegação, não
  menu de aplicação).
- **Alternativas**: `<details>` (o guia desaconselha: anúncio inconsistente); gaveta
  lateral com JS próprio (mais código, foco manual); sempre recolhido (pior no
  computador).

## 7. Rolagem para seções e foco

- **Decisão**: links de âncora (`#produtos`, `#sobre`, `#contato`) e `id` nas seções;
  `scroll-behavior: smooth` só dentro de `@media (prefers-reduced-motion: no-preference)`
  (NFR-009). O cabeçalho **não** é fixo, então não há deslocamento a compensar. A
  navegação por âncora move o ponto de partida da navegação sequencial para o destino
  (comportamento nativo), o que atende ao "foco acompanha o destino" (US1, cenário 2)
  sem `tabindex` nem JS; o E2E verifica que o próximo `Tab` cai dentro da seção.
- **Alternativas**: cabeçalho fixo com `scroll-padding-top` (ocupa espaço no celular,
  sem benefício para uma página curta); mover o foco por JS (desnecessário).

## 8. Tipografia e fonte

- **Decisão**: Inter Variable, auto-hospedada (arquivo `woff2` latino copiado de
  `@fontsource-variable/inter` 5.3.0, licença OFL-1.1, com o arquivo de licença no
  repositório), carregada com `next/font/local` (`display: "swap"`, pré-carregamento e
  métricas de fallback geradas pelo Next.js). `font-size-adjust: from-font` no corpo
  (guia `visually-stable-font-fallbacks`). Tamanhos em `rem`; títulos com
  `clamp()` combinando `rem` e `vw`, máximo ≤ 2,5 × mínimo (guia `typography`);
  `text-wrap: balance` nos títulos e `pretty` nos parágrafos; texto corrido limitado a
  ~65ch (NFR-012).
- **Motivo**: as referências usam uma sem serifa geométrica compacta (estilo Inter), parte
  essencial da identidade; auto-hospedar evita qualquer requisição a outro domínio
  (NFR-003, SC-013). Uma só família variável (~50–70 KB) mantém o custo baixo.
- **Plano B**: se o Lighthouse de celular ficar abaixo de 95 por causa da fonte, trocar
  para a pilha do sistema (`system-ui`) — decisão registrada no `validation.md`.
- **Alternativas**: `next/font/google` (baixa do Google no build: dependência de rede no
  build); pilha do sistema desde o início (perde a identidade das referências).

## 9. Paleta e identidade

- **Decisão**: neutros quase brancos/quase pretos, botão principal escuro e um único
  acento índigo, como nas referências. Tokens e contrastes medidos (WCAG, fórmula de
  luminância relativa):

  | Token              | Claro                 | Escuro                | Uso                                            |
  | ------------------ | --------------------- | --------------------- | ---------------------------------------------- |
  | `bg`               | `#fafafa`             | `#09090b`             | Fundo da página                                |
  | `surface`          | `#ffffff`             | `#141416`             | Cards, painéis                                 |
  | `subtle`           | `#f4f4f5`             | `#18181b`             | Faixa "Sobre"                                  |
  | `ink`              | `#0a0a0a`             | `#fafafa`             | Texto principal                                |
  | `muted`            | `#52525b`             | `#a1a1aa`             | Texto de apoio                                 |
  | `line`             | `#e4e4e7`             | `#27272a`             | Divisórias e bordas decorativas                |
  | `control`          | `#71717a`             | `#71717a`             | Borda de controles identificados só pela borda |
  | `accent`           | `#4f46e5`             | `#818cf8`             | Foco, detalhes                                 |
  | `accent-ink`       | `#4338ca`             | `#a5b4fc`             | Numeração e selos sobre `accent-soft`/`bg`     |
  | `accent-soft`      | `#eef2ff`             | `#1e1b4b`             | Fundo de selos e do painel da vitrine          |
  | `btn` / `btn-ink`  | `#0a0a0a` / `#ffffff` | `#4f46e5` / `#ffffff` | Botão principal                                |
  | `ok-ink` / `ok-bg` | `#15803d` / `#f0fdf4` | `#4ade80` / `#052e16` | Selo "Gratuito"                                |

  Contrastes (mínimo exigido entre parênteses): `ink/bg` 18,97 e 19,06 (4,5); `muted/bg`
  7,41 e 7,76 (4,5); `muted/subtle` 7,03 e 6,91 (4,5); `accent-ink/accent-soft` 7,07 e
  8,02 (4,5); `btn-ink/btn` 19,8 e 6,29 (4,5); `ok-ink/ok-bg` 4,79 e 8,55 (4,5); foco
  `accent` sobre `bg` 6,02 e 6,67 (3); `control` sobre `surface` 4,83 e 3,81 (3). A faixa
  escura de contato usa os valores do tema escuro nos dois temas (`#fafafa` sobre
  `#0a0a0a`: 18,97; `#a1a1aa` sobre `#0a0a0a`: 7,72).

- **Produto no card**: ícone com a cor do próprio produto (Precifica: `#1e3b30` com a
  etiqueta em branco, 12,18:1); a cor do produto aparece só no ícone e na vitrine, nunca
  na identidade da página (FR-001, SC-011).
- **Marca**: wordmark em texto "nativcode factory." ("nativcode" em peso 700, "factory."
  em 400 com `muted`). No cabeçalho (não no rodapé) vem precedido do símbolo "n." no
  acento, o mesmo do favicon (decorativo, `aria-hidden`; 1,25em, acompanha o texto). O
  símbolo entrou a pedido do responsável (2026-12-03), depois do encerramento; o espaço
  mínimo entre a marca e o botão Menu passou de 24 para 12 px para os dois caberem numa
  linha em 320 px. Substituível pelo logotipo definitivo sem mudar o layout
  (Assumptions).
- **Alternativas**: reaproveitar o verde do Precifica (viola FR-001); vários acentos
  (contraria "um único acento" das referências).

## 10. Busca e compartilhamento

- **Decisão**: `metadata` do Next.js no `layout.tsx` com `metadataBase`
  `https://nativcode.com.br`, título, descrição, `alternates.canonical`, Open Graph e
  cartão `summary_large_image`, `lang="pt-BR"`. `app/sitemap.ts` e `app/robots.ts` com
  `export const dynamic = "force-static"` (exigido na exportação estática). Imagem de
  compartilhamento estática `app/opengraph-image.png` (1200 × 630, criada a partir do
  wordmark e do slogan). Dados estruturados `Organization` (JSON-LD em
  `<script type="application/ld+json">`) com `name`, `url`, `email` (quando definido),
  `slogan` e, para cada produto disponível, um `WebApplication` com `url` e
  `offers.price = 0` quando gratuito. O JSON-LD não é executável, então não pede hash na
  CSP.
- **Alternativas**: `opengraph-image.tsx` com `ImageResponse` (mais código para uma
  imagem que muda pouco); dados estruturados em microdados (mais acoplados ao HTML).

## 11. Contato

- **Decisão**: o endereço fica em `src/content/site.ts` como `string | null`. Com
  endereço, a seção mostra um link `mailto:` com o endereço visível. Sem endereço
  (situação atual), a seção mostra o título e para que serve o contato, sem link, e um
  script de verificação de publicação (`pnpm --filter @nativcode/site-web verify:release`)
  falha com mensagem clara. Nenhum endereço inventado.
- **Motivo**: cumpre US6 cenário 3 (publicação bloqueada) sem impedir desenvolvimento e
  testes.
- **Alternativas**: falhar o próprio build sem endereço (bloquearia CI e E2E); endereço
  provisório (proibido pela spec).

## 12. Links externos

- **Decisão**: links para produtos abrem na mesma aba, sem `target="_blank"`, com nome
  acessível "Acessar Precifica, site externo" (o texto visível vem primeiro, WCAG 2.5.3).
- **Motivo**: sem nova aba não há `window.opener` a proteger (NFR-015) nem mudança de
  contexto inesperada; o botão Voltar traz o visitante de volta.
- **Alternativas**: nova aba com `rel="noopener noreferrer"` (mais surpresa para o
  público não técnico).

## 13. Ano dos direitos autorais

- **Decisão**: ano calculado no build (`new Date().getFullYear()`). A publicação anual é
  registrada como item de manutenção no README.
- **Motivo**: página estática, sem JS para isso. Risco aceito: um build antigo mostra o
  ano do build até a próxima publicação.
- **Alternativa**: preencher o ano no navegador (mais JS e risco de diferença na
  hidratação).

## 14. Testes

- **Decisão**:
  - Vitest (ambiente Node) para as funções puras de conteúdo e, com `renderToStaticMarkup`
    (`react-dom/server`, já dependência), para os componentes renderizados com registros de
    teste (produto disponível, produto fictício novo), sem segundo build. Abrange: filtragem por situação,
    estado vazio, produto fictício de teste (SC-008), JSON-LD, entradas do sitemap,
    textos obrigatórios.
  - Playwright + `@axe-core/playwright` sobre o build estático, em 320 px e 1280 px,
    Chromium: seções e textos, navegação e menu (teclado, Esc, foco), tema (sistema
    claro/escuro emulado, troca, recarga, armazenamento bloqueado via script de
    inicialização que faz `localStorage` lançar erro), sem rolagem horizontal (também com
    texto a 200%), nenhuma requisição a outro domínio, só a chave de tema gravada,
    links internos com destino existente, metadados (canônica, OG, JSON-LD,
    `sitemap.xml`, `robots.txt`).
  - Lighthouse 12 (celular e computador) sobre o build servido com compressão, como no
    Precifica (T062), com a configuração registrada no `validation.md`.
  - Manuais: VoiceOver, Safari/WebKit, zoom real e o teste de compreensão de 5 segundos
    (SC-001).
- **Alternativas**: Testing Library para componentes (dependência extra; o E2E cobre a
  interação real).

## 15. Desempenho

- **Decisão**: metas do plano: JavaScript ≤ **190 KB** gzip (soma dos scripts de
  `out/index.html`; a base Next.js 16 + React 19 mede ~174 KB, Precifica T062), CSS ≤
  20 KB gzip, fonte ≤ 1 arquivo. Lighthouse ≥ 95 nas quatro categorias (NFR-001) e LCP
  ≤ 2,5 s, CLS ≤ 0,1 (NFR-002). INP sem medição de campo antes da spec de métricas; em
  laboratório, verificado pelo Total Blocking Time e pela troca de tema/menu sem tarefas
  longas.
- **Alternativas**: zero JS (sem Next.js; fora do catálogo).

## 16. Dependências

Mesmas versões do Precifica (ADR 0003, regra das 24 h reconferida na instalação), sem
Zod. `class-variance-authority`, `clsx` e `tailwind-merge` entram para o botão no padrão
shadcn/ui, escrito à mão como no Precifica (Constitution VI; decisão do responsável na
análise, 2026-12-03). Nova: `@oddbird/popover-polyfill` 0.7.3 (BSD-3-Clause, carregado só sem
suporte nativo). A fonte entra como arquivo, não como dependência.
