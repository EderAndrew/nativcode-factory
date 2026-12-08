# Research — 007 OrçaPro MVP

Decisões técnicas do plano. Cada seção traz decisão, justificativa e alternativas. Onde
a decisão repete a do ReciboJá (spec 006, ADR 0009), a seção diz isso e registra só o
que muda; nenhum código do ReciboJá é importado (NFR-024): o que se reaproveita é
reescrito ou copiado como arquivo de dados (fontes).

## §1 Aplicação e nível de arquitetura

- **Decisão**: nível A. `apps/orcapro/web` (`@nativcode/orcapro-web`), Next.js com
  `output: "export"` (ADR 0005), mesmas versões que o ReciboJá já usa no lockfile: Next
  16.4.6, React 19.3.1, Tailwind 4.3.5, TypeScript da raiz. Rotas estáticas: `/`,
  `/privacidade/`, `/termos/` e a 404. Porta dos E2E: **4176** (4174 site, 4175 ReciboJá).
- **Justificativa**: nenhum dado sai do dispositivo; uma página estática atende todos os
  requisitos e reaproveita a publicação estática da spec 005.
- **Alternativas**: rota dentro do ReciboJá (viola Constitution II); Vite sem Next (foge
  do catálogo e da publicação pronta).

## §2 Dependências

- **Decisão**: **nenhuma dependência nova no repositório**. O OrçaPro usa as mesmas
  versões exatas já instaladas e auditadas para o ReciboJá (`next`, `react`,
  `react-dom`, `jspdf` 4.2.1, `class-variance-authority`, `clsx`, `tailwind-merge`;
  dev: Tailwind, Vitest, Vite, `pdfjs-dist`, Playwright, axe, ESLint). Como as versões já
  estão no lockfile, a regra das 24 h (ADR 0003) está satisfeita; a instalação é
  reconferida com `pnpm install --frozen-lockfile` depois de declarar o app.
- **Não adotados**: Zod (§9), React Hook Form, `lucide-react` (§14), Radix, bibliotecas
  de drag and drop, de datas, de CPF/CNPJ, de cor e de toast.
- **Justificativa**: menor superfície de supply chain e mesmo orçamento de JavaScript
  inicial medido no ReciboJá (191,3 KB gzip, meta ≤ 200 KB).

## §3 Modelo único paginado (prévia, impressão e PDF)

O maior risco da spec é a paginação idêntica nas três saídas (FR-039, SC-006).

- **Decisão**: uma função pura `paginar(documento, metricas) → Pagina[]` calcula, em mm,
  **cada linha de texto** e a posição de cada bloco em cada página, usando as larguras
  dos caracteres da fonte do PDF (§4). As três saídas consomem esse resultado:
  - **PDF**: desenha as linhas nas coordenadas calculadas (jsPDF `text`), sem quebrar
    texto por conta própria.
  - **Prévia e impressão**: renderizam as mesmas páginas em HTML, uma folha A4 por
    página, cada linha num elemento próprio com `white-space: pre` e posição em mm. O
    navegador nunca decide quebras de linha nem de página.
- **Regras de quebra** (contracts/documento.md): linhas de um item ficam juntas (E21);
  cabeçalho da tabela repetido em cada página com itens; bloco de totais e cada
  assinatura indivisíveis (E22); condições e observações podem continuar na página
  seguinte linha a linha, com o rótulo repetido como "(continuação)"; rodapé "Criado
  com OrçaPro · Página X de Y" em todas.
- **Escala da prévia**: a folha é um contêiner `container-type: inline-size` de
  proporção A4; medidas em `cqi` derivadas de mm (`1mm = 100cqi / 210`), como no
  ReciboJá. A largura medida na fonte do PDF e a renderizada pela Inter variável da
  página diferem em frações de ponto (kerning); a área útil de cada linha reserva 1,5%
  de folga para que a linha nunca transborde na prévia.
- **Consistência (SC-007)**: o texto extraído do PDF (`pdfjs-dist`) é comparado, página a
  página, com o texto das linhas do modelo e com o texto renderizado da prévia.
- **Alternativas**:
  - Prévia como imagem do PDF (renderizar o PDF com pdf.js na página): fiel, mas ~400 KB
    a mais e geração a cada tecla; descartada por NFR-003 e NFR-005.
  - HTML com quebra do navegador e `break-inside: avoid` na impressão; PDF com
    `splitTextToSize`: dois motores de quebra, paginação divergente; é exatamente o
    risco que a spec manda eliminar.
  - Gerar o PDF a partir do HTML (`jsPDF.html` + html2canvas): texto como imagem ou
    dependência opcional que o repositório exclui; descartada.

## §4 Fontes e métricas

- **Página**: Inter variável WOFF2 auto-hospedada com `next/font/local` e o `OFL.txt`,
  arquivo copiado do site/ReciboJá.
- **PDF**: Inter Regular e SemiBold em TTF, o mesmo subconjunto Latin do ReciboJá
  (research §3 da spec 006), copiados para `apps/orcapro/web/public/fontes/` com SHA-256
  conferido contra os do ReciboJá e registrado no `validation.md`.
- **Métricas**: `scripts/gerar-metricas.mjs` (Node, só no desenvolvimento) carrega as
  duas TTF no jsPDF e grava `src/domain/metricas-inter.ts` com a largura de cada
  caractere suportado nos dois pesos (unidades por 1000 em do tamanho), mais a altura das
  linhas. Assim a paginação usa exatamente as larguras do jsPDF sem carregar o jsPDF na
  abertura (NFR-005). Um teste Vitest compara a tabela com `getTextWidth` do jsPDF para
  uma amostra e falha se as fontes mudarem sem regenerar.
- **Caracteres fora do subconjunto** (E20): recusados na entrada e no arquivo aberto, com
  mensagem, pela mesma lista de faixas derivada do subconjunto.
- **Alternativas**: medir com canvas no navegador (larguras da fonte da página, não da
  do PDF; diverge); carregar o jsPDF na abertura para medir (fere NFR-005); fonttools em
  Python para extrair métricas (dependência de ferramenta a mais; o jsPDF já está no
  projeto).

## §5 Geração do PDF

- **Decisão**: jsPDF 4.2.1 por `import()` dinâmico no primeiro pedido, pré-carregado no
  primeiro `pointerenter`/`focus` de "Baixar PDF" (como no ReciboJá); A4 retrato,
  `addPage` por página do modelo; metadados sem dados pessoais (`title: "Orçamento"`,
  `creator: "OrçaPro"`). Opcionais do jsPDF continuam excluídas por
  `ignoredOptionalDependencies` (já no `pnpm-workspace.yaml`).
- **Tempo máximo** (FR-047, E33): a geração corre numa promessa com **limite de 20 s**
  (`AbortSignal.timeout` ou `setTimeout` com corrida); passado o limite, o estado vira
  "falhou" com "Tentar de novo", e um resultado tardio é descartado (um contador de
  geração identifica a tentativa atual). Lição da spec 006 (T076), em que o botão ficou
  preso em "Gerando PDF…" num aparelho Android.
- **INP**: o botão troca para "Gerando PDF…" e o trabalho começa depois da pintura
  (`requestAnimationFrame` + `setTimeout`).
- **Download**: `Blob` + link temporário com `download`, endereço `blob:` revogado
  depois de 10 s (padrão do ReciboJá, reescrito no app). A CSP não precisa de `blob:`
  para navegação de download.
- **Alternativas**: as mesmas do ADR 0009 (`pdf-lib`, `pdfmake`, `@react-pdf/renderer`,
  impressão do navegador como PDF).

## §6 Números: dinheiro, quantidade e percentual

- **Decisão**: inteiros `bigint`, sem ponto flutuante em nenhuma conta:
  - Dinheiro em **centavos**; máximo por valor unitário R$ 99.999.999,99; total do
    orçamento até R$ 999.999.999,99 (acima disso, erro "Valor total acima do limite").
  - Quantidade em **milésimos** (até 3 casas, E4), de 0,001 a 999.999,999.
  - Percentual em **centésimos de ponto** (até 2 casas), de 0 a 100,00.
- **Contas** (FR-024, FR-025, E5):
  - total do item = arredonda(quantidade_milésimos × valor_centavos / 1000);
  - subtotal = soma dos totais já arredondados;
  - desconto percentual = arredonda(subtotal × percentual_centésimos / 10000);
  - total = subtotal − desconto + despesas, nunca negativo (desconto fixo > subtotal é
    erro, não truncamento).
  - `arredonda` = meio para cima sobre valores positivos (divisão inteira com resto ×
    2 ≥ divisor).
- **Entrada**: "Regras de entrada numérica" da spec. Funções próprias, reescritas a
  partir da convenção do ReciboJá, com os mesmos casos de teste mais quantidade e
  percentual.
- **Exibição**: `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`
  sobre o valor convertido só para exibição; quantidade sem zeros à direita ("2,5",
  "1", "0,125").

## §7 Datas

- **Decisão**: emissão em `<input type="date">` sem `max` (E16 aceita futuro), `min`
  `1900-01-01`, valor inicial "hoje" local definido depois da hidratação; validade em
  dias por `<input type="text" inputmode="numeric">` (1 a 365, padrão 15). Vencimento =
  emissão + dias, calculado em UTC sobre a data `AAAA-MM-DD` (sem fuso deslocando o dia;
  virada de mês, ano e bissexto testados). Exibição `dd/mm/aaaa` no documento.
- **Alternativas**: biblioteca de datas (nenhuma conta com fuso); `type="number"` para
  dias (setas e rolagem mudam o valor sem querer; o guia `forms` prefere `inputmode`).

## §8 CPF, CNPJ, telefone e e-mail

- **CPF/CNPJ**: mesmas regras do ReciboJá (research §7 da spec 006), reescritas: CPF
  módulo 11 com recusa de sequências; CNPJ numérico e alfanumérico (valor do caractere =
  ASCII − 48); decisão pelo número de caracteres significativos; exibição formatada.
- **Telefone/WhatsApp**: só dígitos depois de remover espaços, parênteses, hífen, ponto e
  `+`; aceita 10 ou 11 dígitos (DDD + número) ou 12/13 com o prefixo `55`; DDD de 11 a
  99; com 11 dígitos, o número começa com 9. Exibição `(11) 99999-1234` ou
  `(11) 3333-4444`. `type="tel"` com `autocomplete` por seção (abaixo).
- **E-mail**: `type="email"` com `autocomplete="email"` no fornecedor; validação própria
  simples (uma `@`, domínio com ponto, sem espaços, até 100 caracteres). Sem verificação
  de existência.
- **Autocomplete**: sem `autocomplete="off"`; os campos usam tokens com seção
  (`section-fornecedor name`, `section-cliente email`…) para o preenchimento automático do
  navegador não misturar os dados do fornecedor com os do cliente. Conferir o guia
  `autofill-address-form` na implementação.

## §9 Estado, validação e alterações não salvas

- **Estado**: `useReducer` com o orçamento bruto (texto digitado de cada campo, itens com
  `id` estável de `crypto.randomUUID()`) e um "tocado" por campo; funções puras
  interpretam cada campo e devolvem valor ou erro. O documento é montado por
  `montarOrcamento(estado)` (data-model) e paginado por `paginar` (§3).
- **Validação** (guias `forms`, `validate-input-after-interaction`,
  `accessible-error-announcement`): erro ao sair do campo ou ao pedir PDF, impressão ou
  salvamento; some no `input` quando fica válido; ao pedir PDF/impressão com erro, a
  primeira seção com erro abre e o foco vai ao primeiro campo inválido; um resumo é
  anunciado na região de status.
- **Zod não adotado**: as regras de campo já existem como funções puras (necessárias para
  a prévia); validar o arquivo aberto com **as mesmas funções** garante limites
  idênticos entre formulário e arquivo (FR-051) sem um segundo esquema para manter.
- **Alterações não salvas** (FR-059 a FR-065):
  - `serializarOrcamento(estado)` produz o JSON canônico (contracts/arquivo.md);
    `referencia` guarda a serialização no último salvamento ou abertura (ou do estado
    inicial, calculada depois de definir a data de hoje). `alterado = serializar(atual)
!== referencia`. A serialização é feita só quando o estado muda (memo), fora do
    caminho crítico da digitação, e o logotipo entra como uma impressão digital curta
    (tamanho + 64 primeiros caracteres + 64 últimos), não a `data:` URL inteira, para a
    comparação ficar barata.
  - Baixar PDF e imprimir não mexem na referência (FR-061).
  - `beforeunload`: ouvinte registrado só enquanto `alterado` é verdadeiro e removido
    quando volta a falso, chamando `event.preventDefault()` (sem texto próprio; os
    navegadores mostram a mensagem nativa). Registrar só quando necessário preserva o
    back/forward cache. Safari no iOS e alguns navegadores móveis não mostram o aviso:
    limitação registrada (NFR-014).
  - Nada vai para `localStorage`, `sessionStorage`, IndexedDB, cookies ou Cache Storage
    (FR-059); só a chave do tema.

## §10 Seções expansíveis

- **Decisão** (guia `accordion`): sete `<details>` adjacentes, **não exclusivos** (sem
  `name`), dentro de um contêiner com `aria-labelledby` apontando para "Seu orçamento";
  `<summary>` sem título dentro (o guia proíbe heading no `summary`), com ícone, nome da
  seção e o resumo (FR-009) numa linha secundária; indicação de erro em texto ("Revise 2
  campos") além da cor. Sem navegação por setas nem `tabindex` móvel. Abertas na
  abertura: 1 a 4 (FR-010). Animação de abertura só com `interpolate-size`/
  `::details-content` onde houver suporte e desligada em `prefers-reduced-motion`
  (progressivo, sem fallback necessário).
- **Busca na página** (guia `search-hidden-content`): o conteúdo de um `<details>`
  fechado já é encontrado pelo "Localizar" do navegador e por links de fragmento, sem
  implementação extra; por isso não se usa `hidden="until-found"`.
- **Alternativas**: componente de acordeão com JavaScript e ARIA próprios (desnecessário).

## §11 Itens: lista dinâmica, reordenação e desfazer

- **Estrutura**: `<ol>` com um `<li>` por item, título "Item N" (número da posição) e um
  grupo de campos com `aria-labelledby` no título, para cada campo ter nome acessível
  com o número do item (NFR-007). Desktop: grade compacta numa linha (descrição larga,
  unidade, quantidade, valor unitário, total, ações); celular: bloco empilhado
  (FR-020), por consulta de contêiner.
- **Ações por item**: "Mover para cima", "Mover para baixo", "Duplicar" e "Remover" como
  botões com rótulo acessível que inclui o número do item; no celular, as ações ficam num
  menu de ações do item (`<button>` + `popover`) para caber em 320 px, com alvos de 44 px.
  O `popover` é Baseline desde 2025-01; o fallback do guia (polyfill condicional) não
  é necessário porque o menu degrada para os botões visíveis quando
  `HTMLElement.prototype.popover` não existe.
- **Reordenação** (guia `dynamic-sort`): os nós existentes são movidos (chaves estáveis
  no React preservam os elementos), a ordem do DOM é a visual, o foco **fica no botão
  que moveu**, que acompanha o item; uma única mensagem é escrita numa região
  `role="status"` já presente ("Item 3 movido para a posição 2"). Sem `aria-live` na
  lista. Animação opcional com transição de visualização escopada à lista só onde
  houver suporte e sem movimento reduzido.
- **Adicionar e duplicar**: foco no campo de descrição do item novo ou duplicado;
  anúncio "Item N adicionado".
- **Remover com desfazer** (FR-018): o guia `persistent-toast-notifications` desaconselha
  toasts com ações que não existem fora deles e toasts junto com mudança de foco. Por
  isso o desfazer é um **aviso em linha** que ocupa o lugar do item removido ("Item 2
  removido. Desfazer"), com o foco movido para o botão "Desfazer"; o aviso some na
  próxima mudança da lista ou ao sair do item, sem prazo curto que corra contra quem
  usa leitor de tela. Remover um item vazio não deixa aviso.
- **Alternativas**: arrastar e soltar (o guia `drag-and-drop` exige alternativa por
  teclado; os botões já cobrem a necessidade); confirmação antes de remover
  (interrompe; a spec decidiu pelo desfazer).

## §12 Salvar e abrir orçamento

- **Salvar**: valida o formato dos campos preenchidos (FR-034); monta o JSON canônico
  (contracts/arquivo.md), cria um `Blob` `application/json` e baixa com o mesmo padrão do
  PDF; nome `orcamento-<número seguro ou data de emissão>.json`. Depois, atualiza a
  referência (§9) e mostra em linha, na barra do orçamento, com anúncio: "Arquivo do
  orçamento gerado. Confira a pasta de downloads." (FR-063). A API de escolha de local
  de gravação (`showSaveFilePicker`) não é Baseline e não é usada; por isso a mensagem
  nunca diz "salvo no disco".
- **Abrir**: `<input type="file" accept=".json,application/json">` oculto acionado pelo
  botão "Abrir orçamento"; ao escolher:
  1. recusar acima de **4 MB** pelo `file.size`, antes de ler (NFR-020);
  2. `await file.text()`; `JSON.parse` em `try` (nunca `eval`, nunca `reviver` com
     lógica);
  3. validar a estrutura e cada campo com as funções do formulário (contracts/arquivo.md),
     recusando o arquivo inteiro no primeiro problema (E27 a E29);
  4. reprocessar o logotipo como um upload (§13) a partir da `data:` URL;
  5. com alterações não salvas, pedir confirmação de substituição (FR-052); confirmado,
     substituir o estado, fechar o aviso de desfazer, definir a referência e anunciar
     "Orçamento aberto.".
     Cancelar a escolha (evento `cancel` do input) não muda nada (E30). O `value` do input é
     zerado depois, para permitir abrir o mesmo arquivo de novo.
- **Mensagem de erro** (FR-053): única, genérica, sem eco do conteúdo; o tipo do erro
  fica só nos testes.
- **Alternativas**: `File System Access API` (não Baseline); arrastar arquivo para a
  página (não pedido); Zod para o esquema (§9).

## §13 Logotipo

- **Decisão**: mesmo procedimento do ReciboJá (research §4 da spec 006), reescrito no
  app: recusa acima de 2 MB antes de ler; formato pela assinatura (PNG, JPEG, WebP; SVG
  nunca); dimensões do cabeçalho com limite de 6000 px e 24 MP antes de decodificar;
  `createImageBitmap` e redesenho em canvas com o lado maior limitado a **800 px** (em
  vez de 1000), exportado em PNG e mantido como `data:` URL.
- **Por que 800 px**: o logotipo também vai no arquivo JSON; 800 px na área de 48 × 20 mm
  ainda dão mais de 400 dpi, e o PNG resultante fica menor (cabe com folga no limite de
  4 MB do arquivo, em base64).
- **Arquivo aberto**: a `data:` URL do JSON passa pelo mesmo caminho (assinatura PNG,
  dimensões, decodificação e redesenho); qualquer falha recusa o arquivo inteiro.

## §14 Ícones e logotipo do produto

- **Ícones**: SVG inline copiados do Lucide (ISC), num arquivo do app, com a licença
  registrada (como no Precifica e no ReciboJá): file-text, user, building, calendar,
  list, percent, file-signature/handshake, palette, chevron, plus, copy, trash, arrow-up,
  arrow-down, more-vertical, download, printer, folder-open, save, file-plus, eye,
  maximize, x, chevron-left/right, lock, sun, moon, undo.
- **Logotipo do OrçaPro**: marca própria em SVG (quadrado arredondado na cor primária com
  uma folha de documento e um traço de "check"), desenhada no app, sem semelhança com
  marcas de terceiros; versões para cabeçalho, favicon (`icon.svg`), `apple-icon.png` e
  imagem de compartilhamento. Aprovada pelo responsável junto com as evidências visuais.

## §15 Cor de destaque do documento

- **Decisão**: grupo de opções (`<fieldset>` com rádios estilizados como amostras) com
  oito cores sugeridas, todas verificadas com contraste ≥ 4,5:1 contra o branco:
  `#C2410C` (padrão, 5,18), `#B91C1C` (6,47), `#BE123C` (6,29), `#A21CAF` (6,32),
  `#6D28D9` (7,10), `#1D4ED8` (6,70), `#0F766E` (5,47), `#334155` (10,35); mais
  "Outra cor" com `<input type="color">`.
- **Regra de aceitação** (FR-029): a cor precisa de contraste ≥ 4,5:1 com o branco **e**
  com a faixa do total (a própria cor misturada a 8% com o branco), porque o valor total
  é escrito na cor sobre essa faixa. Se não atingir, a cor é recusada com a mensagem
  "Essa cor fica clara demais no documento. Escolha uma cor mais escura." e a anterior
  fica.
- **Escopo** (FR-030): a cor entra só como variável CSS no elemento do documento e como
  cor de desenho no PDF; nunca nos tokens da interface.

## §16 Prévia, páginas e ampliação

- **Prévia**: mostra uma página por vez na coluna da direita, com "A4 · N páginas" e, com
  N > 1, botões "Página anterior" e "Próxima página" e o texto "Página X de Y" numa região
  `role="status"`; a página atual se ajusta se o número de páginas diminuir. Fundo branco
  e `color-scheme: only light` no documento (guia
  `component-specific-light-dark-theme`).
- **Selo de exemplo** (FR-036): com o formulário vazio, a prévia mostra o orçamento de
  exemplo com o selo "Exemplo", e as ações de exportação e "Salvar" validam o orçamento
  real (sem usar o exemplo).
- **Ampliação** (FR-038): `<dialog>` modal (guia `dialog`, como a confirmação do
  ReciboJá) com a página em largura maior (até 900 px), rolagem própria, os mesmos
  controles de página, fechar por botão e por `Esc`; o foco volta ao botão "Ampliar".
- **Desktop**: a coluna da prévia é `position: sticky` com `top` igual à altura do
  cabeçalho mais um respiro, ativada só com `@media (min-height: 760px)`, para nunca
  esconder as ações em telas baixas (FR-005, "quando houver espaço").
- **Celular** (FR-006): barra fixa inferior com "Ver prévia" e "Baixar PDF", visível só
  quando a prévia não está na tela e nenhum campo tem foco, com espaço reservado no fim
  da página (padrão do ReciboJá); "Ver prévia" rola até a prévia e põe o foco nela.

## §17 Confirmações

- **Decisão**: um componente de confirmação com `<dialog>` + `showModal()`, `<form
method="dialog">`, foco inicial em "Cancelar" e decisão por `returnValue` (padrão do
  ReciboJá, reescrito), usado em: "Novo orçamento" com alterações não salvas e
  "Substituir orçamento" ao abrir arquivo. Textos em contracts/ui.md.

## §18 Tema

- **Decisão**: mesmo padrão do site e do ReciboJá (guia `dark-mode-toggle`): script
  inline mínimo antes da primeira pintura (hash na CSP pelo `csp-estatica`), atributo
  `data-color-scheme`, tokens com `light-dark()` e fallback, chave `orcapro-tema`
  (`light`/`dark`; ausente = sistema), sincronização entre abas pelo evento `storage`.

## §19 Tokens e contraste (NFR-009)

Contraste calculado (WCAG 2.x) em 2026-12-06 para os tokens da spec:

| Par                               | Claro | Escuro |
| --------------------------------- | ----- | ------ |
| Primary sobre Background          | 4,96  | 7,73   |
| Primary sobre Card                | 5,18  | 6,70   |
| Primary Foreground sobre Primary  | 5,18  | 7,73   |
| Foreground sobre Background       | 14,52 | 16,74  |
| Muted Foreground sobre Background | 4,59  | 6,93   |
| Muted Foreground sobre Card       | 4,80  | 6,01   |
| Muted Foreground sobre Accent     | 4,52  | —      |
| Primary sobre Accent              | 4,88  | —      |
| Foreground sobre Accent           | —     | 14,99  |
| Highlight `#FB923C` sobre Card    | 2,26  | —      |
| Border sobre Card (componente)    | 1,26  | 1,48   |

- Texto: todos os pares de texto passam de 4,5:1.
- **Highlight** não pode ser usado em texto nem em componente sobre fundo claro; fica
  restrito a detalhe decorativo (por exemplo, o traço do logotipo).
- **Border** não atinge 3:1: serve só para divisórias e contornos de cartão, que não
  são o único indicador de nada. Bordas de **campos** (que identificam o controle) usam
  um token novo **Input**: `#78716C` no claro (4,80:1 sobre Card) e `#78716C` no escuro
  (3,16:1 sobre Card). Foco: anel de 2 px em Primary com afastamento (≥ 3:1 nos dois
  temas).
- **Tokens que a spec não define** (escuro: Secondary e Highlight; ambos: Success,
  Destructive, Warning): Secondary escuro `#FDBA74`; Destructive `#B91C1C` claro (6,47
  sobre Card) e `#F87171` escuro; Success `#15803D` claro e `#4ADE80` escuro; Warning
  `#B45309` claro e `#FBBF24` escuro. Valores conferidos com o mesmo cálculo na
  implementação dos componentes e registrados no `validation.md`.

## §20 Referência de design

- **modern-web-guidance**: skill consultada em 2026-12-06, versão `2026_11_26-0b45137d`
  (`pnpx modern-web-guidance@latest`). Guias usados: `accordion`,
  `search-hidden-content`, `dynamic-sort`, `persistent-toast-notifications` (motivo de
  não usar toast no desfazer), e, já adotados pelo ReciboJá e reaplicados aqui,
  `dialog`, `dark-mode-toggle`, `component-specific-light-dark-theme`, `forms`,
  `validate-input-after-interaction`, `accessible-error-announcement`. Reconsultar na
  implementação de cada tela (CLAUDE.md, "Interface web") e registrar a versão no
  `validation.md` se mudar.

## §21 Limites de entrada

| Campo                                   | Limite                                  | Motivo                                 |
| --------------------------------------- | --------------------------------------- | -------------------------------------- |
| Nome ou razão social (cada parte)       | 120 caracteres                          | Duas linhas no cabeçalho do documento  |
| Nome fantasia                           | 80 caracteres                           | Uma linha em destaque                  |
| CPF/CNPJ                                | 18 caracteres com pontuação             | Formato do CNPJ                        |
| Telefone                                | 20 caracteres                           | Com `+55` e pontuação                  |
| E-mail                                  | 100 caracteres                          | Uma linha                              |
| Endereço                                | 200 caracteres, 3 linhas                | Bloco de altura conhecida no cabeçalho |
| Número do orçamento                     | 20 caracteres                           | Uma linha no topo                      |
| Título da proposta                      | 120 caracteres                          | Até duas linhas                        |
| Validade                                | 1 a 365 dias                            | Spec, E15                              |
| Itens                                   | 100                                     | Memória e paginação previsíveis (E9)   |
| Descrição do item                       | 300 caracteres, 6 linhas                | Item nunca maior que uma página (E21)  |
| Unidade                                 | 12 caracteres                           | Coluna estreita                        |
| Quantidade                              | 0,001 a 999.999,999                     | §6                                     |
| Valor unitário / despesas               | R$ 0,00 a R$ 99.999.999,99              | §6                                     |
| Total do orçamento                      | até R$ 999.999.999,99                   | §6                                     |
| Descrição das despesas                  | 60 caracteres                           | Uma linha no resumo                    |
| Condições de pagamento, prazo, garantia | 1.000 caracteres e 15 linhas cada       | Podem continuar na página seguinte     |
| Observações                             | 2.000 caracteres e 30 linhas            | Idem                                   |
| Logotipo                                | 2 MB, 6000 px, 24 MP; reencode ≤ 800 px | §13                                    |
| Arquivo do orçamento                    | 4 MB                                    | §12                                    |

`maxlength` nos campos e validação no domínio para texto colado e arquivo aberto;
contador "{usados} de {limite}" a partir de 80% do limite, como no ReciboJá. O teste de
paginação usa o pior caso (100 itens com descrição máxima e todas as condições no
limite) e verifica que nada sai da área útil.

## §22 Desempenho

- JS inicial ≤ **200 KB gzip** (scripts de `out/index.html`), jsPDF e fontes do PDF fora.
  O lote de métricas (§4) entra no inicial (~8 KB) e é medido.
- Prévia ≤ 100 ms com 20 itens (NFR-003): `paginar` é linear no número de linhas;
  medição com 100 itens no celular de referência; se passar, a prévia usa
  `useDeferredValue` para a paginação (a digitação continua imediata).
- PDF de 3 páginas ≤ 3 s (NFR-004), medido no celular de referência.

## §23 Privacidade e segurança (OWASP Top 10:2025)

- **Referências**: OWASP Top 10:2025 e ASVS 5.0.0 como referência de verificação, sem
  nível formal (como Precifica e ReciboJá). API Security e MASVS não se aplicam.
- **A01/A05**: só arquivos estáticos; cabeçalhos e CSP da spec 005 (`csp-estatica out
--form-action none`), sem `blob:` nem `unsafe-*` para scripts.
- **A03 (injeção/XSS)**: texto do usuário e do arquivo aberto sempre como texto (React
  escapa; proibido `dangerouslySetInnerHTML`, conferido por lint/grep, com uma única
  exceção autorizada pelo responsável em 2026-12-07: o script de tema de §18, uma
  constante do código sem texto do usuário, liberada na CSP pelo hash); no PDF como
  string. Caracteres de controle removidos; cor aceita só no formato `#RRGGBB`
  (nunca valor CSS livre, evitando injeção de estilo pelo arquivo).
- **Entrada não confiável (arquivo)**: tamanho antes de ler, `JSON.parse` sem reviver,
  propriedades lidas só por lista conhecida (chaves extras ignoradas; `__proto__`,
  `constructor` e `prototype` nunca copiadas: o estado é construído campo a campo, sem
  `Object.assign` nem spread do objeto lido), limites do formulário, logotipo
  reprocessado. Mensagem genérica sem eco do conteúdo.
- **A06/A08**: nenhuma dependência nova; `pnpm audit --prod --audit-level high` no CI;
  fontes com SHA-256.
- **Dados**: nada em armazenamento do navegador além do tema (teste E2E inspeciona
  `localStorage`, `sessionStorage`, IndexedDB e cookies); nada no endereço; sem
  `console.*` (lint); teste E2E que observa todas as requisições do fluxo completo, com
  abertura e salvamento de arquivo, e falha se alguma levar dados.
- **Validação só no cliente** (Constitution V): sem servidor nem fronteira de confiança
  além do dispositivo; mesma justificativa do ADR 0005 e do ADR 0009, registrada no ADR 0010.

## §24 Publicação (unidade `orcapro`)

- **Decisão**: quinta unidade da spec 005, estática como `precifica` e `reciboja`,
  estendendo as listas existentes (FR-071), sem nova abstração:
  - `infra/ci/precisa-publicar.mjs` (pasta `apps/orcapro/web`), `empacotar.mjs` e
    `infra/servidor/publicar.mjs` (arquivos obrigatórios `index.html`,
    `privacidade/index.html`, `termos/index.html`, `404.html`), `smoke.mjs` (página
    inicial com o título, páginas legais, 404, fonte do PDF, certificado e redirecionamento
    HTTP → HTTPS).
  - Workflow: E2E do novo app no `verificar`, pacote e artefato `pacote-orcapro`, job
    `publicar-orcapro` (grupo `producao-orcapro`), opção no `workflow_dispatch` e no
    `reverter`.
  - Nginx: `infra/nginx/orcapro.nativcode.com.br.conf`, cópia do modelo do ReciboJá
    (HTTPS, 301, cabeçalhos comuns, cache, `map`/`log_format` próprios e registro em
    `/var/log/nginx/orcapro/visitas.log`). Cada domínio mantém o próprio arquivo
    autocontido, como já é o padrão: desligar um site nunca quebra a configuração de
    outro (Constitution II).
  - Servidor (responsável): DNS `orcapro`, pasta `/srv/nativcode/orcapro`, certificado
    `certonly --webroot`, pasta de registros, site no Nginx após `nginx -t`, logrotate e
    reinstalação do `publicar.mjs` novo antes do primeiro merge com o job.
- **ADR**: a lista de unidades do ADR 0008 (decisão 1), já emendada pelo ADR 0009, ganha
  `orcapro`; registrado como emenda no ADR 0010 (proposto neste plano), sem mudar as
  demais decisões do 0008. As decisões do 0008 cobrem o mecanismo; só a lista muda.

## §25 Métrica de visitas sem IP

- **Decisão**: mesmo formato do ReciboJá (research §17 da spec 006): registro próprio do
  domínio com data-hora, método, caminho, status e indicador de robô; sem IP, user agent,
  referer nem consulta; logrotate semanal com 53 rotações em
  `infra/servidor/logrotate-orcapro` (arquivo por domínio, instalado e removido
  independentemente).
- **Contagem sem duplicar** (FR-071): `infra/servidor/visitas-reciboja.sh` passa a
  `infra/servidor/visitas.sh <reciboja|orcapro> [dias]`, que escolhe a pasta
  `/var/log/nginx/<unidade>` por uma lista fechada e mantém o resto igual. O teste existente
  vira teste das duas unidades; o job `verificar` roda `shellcheck` no novo nome;
  `CLAUDE.md` e `infra/README.md` atualizam o comando. No servidor, o responsável troca a
  cópia do script (sem mudar Nginx nem logrotate do ReciboJá).
- **Smoke**: o `User-Agent: nativcode-smoke/1` já é ignorado na contagem.
- **Alternativas**: segundo script copiado (`visitas-orcapro.sh`, duplicação rejeitada
  pelo responsável); um único `log_format` compartilhado no `conf.d` (acopla os domínios
  e muda a configuração do ReciboJá no ar sem ganho real).

## §26 Site institucional

- **Decisão**: último passo, depois da verificação em produção: entrada em
  `apps/site/web/src/content/produtos.ts` com nome "OrçaPro", categoria "Documentos e
  produtividade", descrição proposta "Crie orçamentos profissionais em PDF
  gratuitamente, sem cadastro, e salve para editar depois." e benefício proposto "Contas
  certas e documento pronto para enviar ao cliente.", ambos para aprovação do
  responsável; `categoriaAplicacao` `BusinessApplication`, cor `#c2410c`, novo ícone
  `"orcamento"` (amplia `IconeProduto` e o componente de ícones do site); `situacao`
  `disponivel`. Testes do site atualizados para três produtos.

## §27 Textos legais

- **Decisão**: o agente redige `/privacidade/` e `/termos/` só com o funcionamento real:
  processamento no dispositivo; nada do orçamento guardado no navegador, só o tema;
  perda dos dados ao fechar ou recarregar sem salvar o arquivo (FR-065); o arquivo salvo
  fica sob responsabilidade da pessoa e contém dados de terceiros (o cliente);
  registro de visitas sem IP; sem cadastro nem terceiros; o orçamento não é contrato
  nem documento fiscal, e o conteúdo é responsabilidade de quem o emite. Aprovação do
  responsável antes da publicação, registrada no `validation.md`.

## §28 Entregáveis de design e evidências

- **Decisão** (Clarifications, Q3): um teste Playwright dedicado
  (`e2e/evidencias.spec.ts`) gera, com dados fictícios fixos e data simulada, as quatro
  capturas (1440 × 900 e 390 × 844, claro e escuro, página inteira), os estados de
  "Estrutura da página" e os dois PDFs (simples e com 3 páginas). Ele **não roda** no
  `test:e2e` padrão (projeto Playwright `evidencias`, executado sob demanda por
  `pnpm --filter @nativcode/orcapro-web evidencias`), grava em
  `specs/007-orcapro-mvp/evidencias/`. As imagens e os PDFs não são versionados
  (`.gitignore`, decisão do responsável em 2026-12-07): saem iguais a cada rodada e são
  gerados de novo quando necessário; só o `componentes.md` fica no repositório.
- **Componentes e tokens**: documentados em `specs/007-orcapro-mvp/evidencias/
componentes.md` (tabela de tokens com contraste, lista de componentes com estados e o
  recorte de captura de cada um). Sem Storybook nem página de demonstração publicada: os
  recortes saem da própria página em estados montados pelo teste.
- **Aprovação**: o responsável aprova as evidências no `validation.md` antes da primeira
  publicação (SC-011).

## §29 Testes

- **Vitest (domínio)**: números (aceitos, recusados, limites), contas e arredondamento
  (tabelas com casos de meio centavo), datas (virada de mês/ano, bissexto, fuso),
  CPF/CNPJ, telefone, e-mail, textos e caracteres, cor e contraste, imagem (assinaturas e
  dimensões), montagem do orçamento (omissões), paginação (1, 20 e 100 itens; item nunca
  partido; totais e assinaturas inteiros; continuação de condições; área útil nunca
  excedida), arquivo (ida e volta idêntica; cada caso de recusa de contracts/arquivo.md),
  alterações não salvas (referência, PDF não marca), métricas iguais às do jsPDF.
- **Vitest (PDF)**: gerar PDFs de 1 e 3 páginas e extrair o texto com `pdfjs-dist`:
  número de páginas igual ao modelo, A4, texto e acentos, "Página X de Y", nenhum dado
  de exemplo, metadados sem dados pessoais.
- **Playwright + axe** (Chromium, 320 px, 390 px e 1440 px; build estático na porta
  4176): US1–US11; abrir e salvar (download real e reabertura; arquivos inválidos de
  `e2e/fixtures/`); aviso de saída (`page.on('dialog')` do tipo `beforeunload` com e sem
  alterações); armazenamento só com o tema; rede sem dados; CSP sem violações; impressão
  (`emulateMedia('print')`: só as folhas, N páginas); axe nos estados principais.
- **Infra (`node:test`)**: unidade `orcapro` nos testes de `precisa-publicar`,
  `empacotar`, `smoke`, `publicar` e `workflow`; `visitas.sh` com as duas unidades e
  argumento inválido; formato de log sem `$remote_addr` no Nginx novo.
- **Manuais** (responsável): leitor de tela, Safari e Firefox, Android e iOS (download,
  impressão, abrir/salvar arquivo, aviso de saída), Lighthouse, usabilidade (SC-001).
